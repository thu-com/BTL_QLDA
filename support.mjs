const CUSTOMER = 'CUSTOMER';
const OFFICER = 'RELATIONSHIP_OFFICER';
const APPRAISER = 'APPRAISER';
const ADMIN = 'ADMIN';
const categories = ['PROCESS', 'DOCUMENT', 'FINANCE', 'STATUS', 'RESULT', 'NEXT_STEP', 'TECHNICAL', 'OTHER'];
const activeReview = ['UNDER_REVIEW', 'SUPPLEMENT_REQUIRED', 'RESUBMITTED', 'PENDING_REPORT'];
const sqlEnum = values => values.map(value => `'${value}'`).join(', ');
const now = () => new Date().toISOString();

export function initSupport(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS support_tickets (
      id INTEGER PRIMARY KEY,
      code TEXT GENERATED ALWAYS AS (
        'HLC-SUP-' || substr(created_at, 1, 4) || substr(created_at, 6, 2) || '-' || printf('%06d', id)
      ) STORED UNIQUE,
      customer_id NOT NULL REFERENCES users(id),
      application_id REFERENCES applications(id) ON DELETE SET NULL,
      assignee_id REFERENCES users(id),
      subject TEXT NOT NULL,
      category TEXT NOT NULL CHECK (category IN (${sqlEnum(categories)})),
      priority TEXT NOT NULL DEFAULT 'NORMAL' CHECK (priority IN ('NORMAL', 'HIGH')),
      status TEXT NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW', 'IN_PROGRESS', 'WAITING_CUSTOMER', 'FORWARDED', 'RESOLVED')),
      request_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      first_reply_at TEXT,
      UNIQUE (customer_id, request_id),
      CHECK ((status = 'NEW') = (assignee_id IS NULL))
    );
    CREATE TABLE IF NOT EXISTS support_messages (
      id INTEGER PRIMARY KEY,
      ticket_id INTEGER NOT NULL REFERENCES support_tickets(id),
      sender_id NOT NULL REFERENCES users(id),
      body TEXT NOT NULL,
      visibility TEXT NOT NULL CHECK (visibility IN ('PUBLIC', 'INTERNAL')),
      client_message_id TEXT,
      at TEXT NOT NULL,
      UNIQUE (sender_id, client_message_id)
    );
    CREATE TABLE IF NOT EXISTS support_forwards (
      id INTEGER PRIMARY KEY,
      ticket_id INTEGER NOT NULL REFERENCES support_tickets(id),
      sender_id NOT NULL REFERENCES users(id),
      receiver_id NOT NULL REFERENCES users(id),
      category TEXT NOT NULL CHECK (category IN ('APPRAISAL', 'TECHNICAL')),
      reason TEXT NOT NULL,
      body TEXT NOT NULL,
      response TEXT,
      close_reason TEXT,
      status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'RESPONDED', 'CANCELLED')),
      request_id TEXT NOT NULL,
      at TEXT NOT NULL,
      closed_at TEXT,
      UNIQUE (sender_id, request_id)
    );
    CREATE TABLE IF NOT EXISTS support_history (
      id INTEGER PRIMARY KEY,
      ticket_id INTEGER NOT NULL REFERENCES support_tickets(id),
      actor_id REFERENCES users(id),
      action TEXT NOT NULL,
      from_status TEXT,
      to_status TEXT NOT NULL,
      from_assignee_id REFERENCES users(id),
      to_assignee_id REFERENCES users(id),
      visibility TEXT NOT NULL CHECK (visibility IN ('PUBLIC', 'INTERNAL')),
      reason TEXT,
      at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS support_by_customer ON support_tickets(customer_id, id);
    CREATE INDEX IF NOT EXISTS support_by_assignee ON support_tickets(assignee_id, status, id);
    CREATE INDEX IF NOT EXISTS support_by_application ON support_tickets(application_id);
    CREATE INDEX IF NOT EXISTS support_message_thread ON support_messages(ticket_id, id);
    CREATE INDEX IF NOT EXISTS support_forward_thread ON support_forwards(ticket_id, id);
    CREATE INDEX IF NOT EXISTS support_forward_inbox ON support_forwards(receiver_id, id);
    CREATE UNIQUE INDEX IF NOT EXISTS support_one_pending ON support_forwards(ticket_id) WHERE status = 'PENDING';
    CREATE INDEX IF NOT EXISTS support_history_thread ON support_history(ticket_id, id);
  `);
}

const ticketQuery = `SELECT t.id, t.code, t.subject, t.category, t.priority, t.status,
    a.id AS applicationId, a.code AS applicationCode, u.name AS customerName,
    t.assignee_id AS assigneeId, t.created_at AS createdAt, t.first_reply_at AS firstReplyAt
  FROM support_tickets t JOIN users u ON u.id = t.customer_id
  LEFT JOIN applications a ON a.id = t.application_id AND a.customer_id = t.customer_id`;
const forwardFields = 'f.id, f.ticket_id AS ticketId, f.category, f.reason, f.body, f.response, f.status, f.at';
const pending = (db, id) => db.prepare("SELECT * FROM support_forwards WHERE ticket_id = ? AND status = 'PENDING'").get(id);
const findTicket = (db, id) => db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(id);
const activeUser = (db, id, role) => id != null && db.prepare('SELECT id FROM users WHERE id = ? AND active = 1 AND role = ?').get(id, role);
const publicStatus = status => status === 'FORWARDED' ? 'IN_PROGRESS' : status;

function projectTicket(ticket, customer = false, queue = false) {
  if (customer) return { ...ticket, status: publicStatus(ticket.status) };
  if (queue) return { ...ticket, applicationId: null, firstReplyAt: null };
  return ticket;
}

function addHistory(db, ticket, actor, action, at, options = {}) {
  const { status = ticket.status ?? 'NEW', assignee = ticket.assignee_id ?? null, visibility = 'PUBLIC', reason = null } = options;
  db.prepare(`INSERT INTO support_history
    (ticket_id, actor_id, action, from_status, to_status, from_assignee_id, to_assignee_id, visibility, reason, at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(ticket.id, actor, action, ticket.status ?? null, status, ticket.assignee_id ?? null, assignee, visibility, reason, at);
}

function setState(db, ticket, status, assignee = ticket.assignee_id) {
  db.prepare('UPDATE support_tickets SET status = ?, assignee_id = ? WHERE id = ?').run(status, assignee, ticket.id);
}

function addMessage(db, id, sender, body, visibility, key, at) {
  db.prepare('INSERT INTO support_messages (ticket_id, sender_id, body, visibility, client_message_id, at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, sender, body, visibility, key, at);
}

function createTicket(db, userId, subject, category, message, appId, key, at) {
  const { id } = db.prepare(`INSERT INTO support_tickets (customer_id, subject, category, application_id, request_id, created_at)
    VALUES (?, ?, ?, ?, ?, ?) RETURNING id`).get(userId, subject, category, appId, key, at);
  addMessage(db, id, userId, message, 'PUBLIC', null, at);
  addHistory(db, { id }, userId, 'CREATED', at);
  return id;
}

function appraisalReceiver(db, ticket) {
  return db.prepare(`SELECT u.id, u.name, 'APPRAISAL' AS category FROM applications a
    JOIN users u ON u.id = a.assigned_to AND u.active = 1 AND u.role = 'APPRAISER'
    WHERE a.id = ? AND a.customer_id = ? AND a.status IN (${sqlEnum(activeReview)})`)
    .get(ticket.application_id, ticket.customer_id);
}

function receiversFor(db, ticket) {
  const appraiser = appraisalReceiver(db, ticket);
  // The provided users schema grants technical forwarding to the ADMIN role.
  const admins = db.prepare("SELECT id, name, 'TECHNICAL' AS category FROM users WHERE active = 1 AND role = 'ADMIN' ORDER BY name, id").all();
  return appraiser ? [appraiser, ...admins] : admins;
}

function eligibleReceiver(db, ticket, receiverId, category) {
  return category === 'TECHNICAL' ? Boolean(activeUser(db, receiverId, ADMIN))
    : appraisalReceiver(db, ticket)?.id === receiverId;
}

function closeForward(db, ticket, id, actor, response, reason, at) {
  const status = response === null ? 'CANCELLED' : 'RESPONDED';
  db.prepare(`UPDATE support_forwards SET status = ?, response = ?, close_reason = ?, closed_at = ?
    WHERE id = ? AND status = 'PENDING'`).run(status, response, reason, at, id);
  setState(db, ticket, 'IN_PROGRESS');
  addHistory(db, ticket, actor, status === 'CANCELLED' ? 'FORWARD_CANCELLED' : 'FORWARD_REPLIED', at,
    { status: 'IN_PROGRESS', visibility: 'INTERNAL', reason });
}

// Call after updating the application, ideally inside the same transaction.
export function reconcileSupport(db, applicationId) {
  db.exec('SAVEPOINT support_reconcile');
  try {
    const rows = db.prepare(`SELECT t.*, f.id AS forward_id, f.receiver_id FROM support_tickets t
      JOIN support_forwards f ON f.ticket_id = t.id WHERE t.application_id = ?
        AND f.status = 'PENDING' AND f.category = 'APPRAISAL'`).all(applicationId);
    for (const ticket of rows) {
      if (!eligibleReceiver(db, ticket, ticket.receiver_id, 'APPRAISAL')) {
        closeForward(db, ticket, ticket.forward_id, null, null, 'Phân công thẩm định không còn hiệu lực.', now());
      }
    }
    db.exec('RELEASE support_reconcile');
  } catch (error) {
    db.exec('ROLLBACK TO support_reconcile; RELEASE support_reconcile');
    throw error;
  }
}

// Called by the account lock code inside its transaction.
export function requeueSupport(db, userId) {
  const at = now();
  const assigned = db.prepare("SELECT * FROM support_tickets WHERE assignee_id = ? AND status <> 'RESOLVED'").all(userId);
  for (const ticket of assigned) {
    const forward = pending(db, ticket.id);
    if (forward) {
      closeForward(db, ticket, forward.id, null, null, 'Tài khoản QHKH phụ trách đã bị khóa.', at);
      ticket.status = 'IN_PROGRESS';
    }
    setState(db, ticket, 'NEW', null);
    addHistory(db, ticket, null, 'REQUEUED', at, { status: 'NEW', assignee: null, reason: 'Tài khoản QHKH phụ trách đã bị khóa.' });
  }
  const received = db.prepare(`SELECT t.*, f.id AS forward_id FROM support_forwards f
    JOIN support_tickets t ON t.id = f.ticket_id WHERE f.receiver_id = ? AND f.status = 'PENDING'`).all(userId);
  for (const ticket of received) {
    closeForward(db, ticket, ticket.forward_id, null, null, 'Tài khoản người nhận đã bị khóa.', at);
  }
}

function requireActor({ db, user, fail }) {
  if (user?.id == null) fail(401, 'Vui lòng đăng nhập.');
  const actor = db.prepare('SELECT id, role, active FROM users WHERE id = ?').get(user.id);
  if (!actor || actor.active !== 1 || !user.active || actor.role !== user.role) fail(403, 'Tài khoản không có quyền truy cập.');
  if (![CUSTOMER, OFFICER, APPRAISER, ADMIN].includes(actor.role)) fail(403, 'Không có quyền truy cập hỗ trợ.');
  return actor;
}

function listSupport(db, actor) {
  const tickets = actor.role === CUSTOMER
    ? db.prepare(`${ticketQuery} WHERE t.customer_id = ? ORDER BY t.id DESC`).all(actor.id).map(t => projectTicket(t, true))
    : actor.role === OFFICER
      ? db.prepare(`${ticketQuery} WHERE t.assignee_id = ? OR (t.status = 'NEW' AND t.assignee_id IS NULL) ORDER BY t.id DESC`)
        .all(actor.id).map(t => projectTicket(t, false, t.status === 'NEW'))
      : [];
  const forwarded = [APPRAISER, ADMIN].includes(actor.role)
    ? db.prepare(`SELECT ${forwardFields} FROM support_forwards f JOIN support_tickets t ON t.id = f.ticket_id
        LEFT JOIN applications a ON a.id = t.application_id AND a.customer_id = t.customer_id
        WHERE f.receiver_id = ? AND (f.category = ? AND
          (f.category = 'TECHNICAL' OR (a.assigned_to = f.receiver_id AND a.status IN (${sqlEnum(activeReview)}))))
        ORDER BY f.id DESC`).all(actor.id, actor.role === ADMIN ? 'TECHNICAL' : 'APPRAISAL')
    : actor.role === OFFICER
      ? db.prepare(`SELECT ${forwardFields} FROM support_forwards f JOIN support_tickets t ON t.id = f.ticket_id
          WHERE t.assignee_id = ? ORDER BY f.id DESC`).all(actor.id)
      : [];
  return { tickets, forwarded };
}

function detailSupport(db, actor, id, fail) {
  const row = findTicket(db, id);
  const customer = actor.role === CUSTOMER && row?.customer_id === actor.id;
  const officer = actor.role === OFFICER && row?.assignee_id === actor.id;
  const queue = actor.role === OFFICER && row?.status === 'NEW' && row.assignee_id === null;
  if (!customer && !officer && !queue) fail(404, 'Không tìm thấy yêu cầu hỗ trợ.');
  const ticket = projectTicket(db.prepare(`${ticketQuery} WHERE t.id = ?`).get(id), customer, queue);
  if (queue) return { ticket, messages: [], history: [], forwarded: [], receivers: [] };
  const messages = db.prepare(`SELECT m.body, m.visibility, u.name AS sender, m.at FROM support_messages m
    JOIN users u ON u.id = m.sender_id WHERE m.ticket_id = ? AND (? OR m.visibility = 'PUBLIC') ORDER BY m.id`).all(id, Number(officer));
  const history = db.prepare(`SELECT h.action, h.from_status AS fromStatus, h.to_status AS toStatus,
      u.name AS actor, h.visibility, h.reason, h.at FROM support_history h LEFT JOIN users u ON u.id = h.actor_id
    WHERE h.ticket_id = ? AND (? OR h.visibility = 'PUBLIC') ORDER BY h.id`).all(id, Number(officer));
  if (customer) for (const entry of history) {
    entry.fromStatus = publicStatus(entry.fromStatus);
    entry.toStatus = publicStatus(entry.toStatus);
    delete entry.reason;
  }
  const forwarded = officer ? db.prepare(`SELECT ${forwardFields} FROM support_forwards f WHERE f.ticket_id = ? ORDER BY f.id`).all(id) : [];
  return { ticket, messages, history, forwarded, receivers: officer && row.status !== 'RESOLVED' ? receiversFor(db, row) : [] };
}

function text(value, label, max, fail, optional = false) {
  if (optional && value == null) return null;
  const clean = typeof value === 'string' ? value.trim() : null;
  if (clean === '' && optional) return null;
  if (!clean || clean.length > max || clean.includes('\0')) fail(400, `${label} không hợp lệ (tối đa ${max} ký tự).`);
  return clean;
}

function externalId(value, label, fail) {
  if (Number.isSafeInteger(value) && value > 0) return value;
  return text(value, label, 128, fail);
}

const ok = { ok: true };

function mutate(ctx, actor, id, action, input, at) {
  const { db, fail, audit, notify } = ctx;
  const isCustomer = actor.role === CUSTOMER;
  const isOfficer = actor.role === OFFICER;
  const forbidden = () => fail(403, 'Không có quyền thực hiện thao tác này.');
  const conflict = () => fail(409, 'Trạng thái yêu cầu không cho phép thao tác này.');
  const keyConflict = () => fail(409, 'Mã gửi lại đã được sử dụng cho nội dung khác.');
  const notFound = () => fail(404, 'Không tìm thấy yêu cầu hỗ trợ.');
  const field = (value, label, max = 5000, optional = false) => text(value, label, max, fail, optional);
  const ticketResult = ticketId => ({ ticket: projectTicket(db.prepare(`${ticketQuery} WHERE t.id = ?`).get(ticketId), isCustomer) });
  const notice = (to, title, message, link = '/support') => {
    if (to != null && db.prepare('SELECT 1 FROM users WHERE id = ? AND active = 1').get(to)) {
      notify(to, title, message, typeof link === 'number' ? `/support/${link}` : link);
    }
  };
  const queueNotice = () => {
    for (const officer of db.prepare("SELECT id FROM users WHERE role = 'RELATIONSHIP_OFFICER' AND active = 1").all()) {
      notice(officer.id, 'Hàng đợi hỗ trợ', 'Có yêu cầu hỗ trợ đang chờ tiếp nhận.');
    }
  };
  const log = (event, ticketId) => audit(actor.id, `SUPPORT_${event}`, `support:${ticketId}`);

  if (action === 'create') {
    if (!isCustomer) forbidden();
    const subject = field(input.subject, 'Chủ đề', 255);
    const category = input.category;
    if (!categories.includes(category)) fail(400, 'Nhóm câu hỏi không hợp lệ.');
    const body = field(input.body, 'Nội dung');
    const key = field(input.requestId, 'requestId', 128);
    const app = input.applicationId == null || input.applicationId === '' ? null
      : db.prepare('SELECT id FROM applications WHERE id = ? AND customer_id = ?')
        .get(externalId(input.applicationId, 'Hồ sơ', fail), actor.id);
    if (app === undefined) fail(404, 'Không tìm thấy hồ sơ của bạn.');
    const previous = db.prepare(`SELECT t.id, t.subject, t.category, t.application_id, m.body FROM support_tickets t
      JOIN support_messages m ON m.ticket_id = t.id WHERE t.customer_id = ? AND t.request_id = ? ORDER BY m.id LIMIT 1`).get(actor.id, key);
    if (previous) {
      if (previous.subject !== subject || previous.category !== category || previous.body !== body || previous.application_id !== (app?.id ?? null)) keyConflict();
      return ticketResult(previous.id);
    }
    const ticketId = createTicket(db, actor.id, subject, category, body, app?.id ?? null, key, at);
    log('CREATED', ticketId);
    notice(actor.id, 'Đã gửi yêu cầu hỗ trợ', 'Yêu cầu của bạn đang chờ tiếp nhận.', ticketId);
    queueNotice();
    return ticketResult(ticketId);
  }

  if (action === 'respond' || action === 'cancel') {
    if (action === 'respond' ? ![ADMIN, APPRAISER].includes(actor.role) : !isOfficer) forbidden();
    const forward = db.prepare('SELECT * FROM support_forwards WHERE id = ?').get(id);
    if (!forward) notFound();
    const ticket = findTicket(db, forward.ticket_id);
    const respond = action === 'respond';
    if (respond ? forward.receiver_id !== actor.id || !eligibleReceiver(db, ticket, actor.id, forward.category)
      : ticket.assignee_id !== actor.id) notFound();
    const response = respond ? field(input.body, 'Phản hồi') : null;
    const reason = respond ? null : field(input.reason, 'Lý do hủy', 1000);
    if (respond ? forward.status === 'RESPONDED' && forward.response === response
      : forward.status === 'CANCELLED' && forward.close_reason === reason) return ok;
    if (forward.status !== 'PENDING' || ticket.status !== 'FORWARDED') conflict();
    closeForward(db, ticket, id, actor.id, response, reason, at);
    log(respond ? 'FORWARD_REPLIED' : 'FORWARD_CANCELLED', ticket.id);
    if (respond) notice(ticket.assignee_id, 'Có phản hồi nội bộ', 'Một lượt chuyển tiếp đã được phản hồi.', ticket.id);
    else if (eligibleReceiver(db, ticket, forward.receiver_id, forward.category)) {
      notice(forward.receiver_id, 'Đã hủy chuyển tiếp', 'Một lượt chuyển tiếp đã được hủy.', `/forwarded/${id}`);
    }
    return ok;
  }

  if (action === 'messages' ? !isCustomer && !isOfficer : action === 'reopen' ? !isCustomer : !isOfficer) forbidden();
  const ticket = findTicket(db, id);
  if (!ticket) notFound();

  if (action === 'claim') {
    if (ticket.assignee_id === actor.id) return ticketResult(id);
    const result = db.prepare(`UPDATE support_tickets SET status = 'IN_PROGRESS', assignee_id = ?
      WHERE id = ? AND status = 'NEW' AND assignee_id IS NULL`).run(actor.id, id);
    if (!result.changes) conflict();
    addHistory(db, ticket, actor.id, 'CLAIMED', at, { status: 'IN_PROGRESS', assignee: actor.id });
    log('CLAIMED', id);
    notice(ticket.customer_id, 'Yêu cầu đã được tiếp nhận', 'Nhân viên QHKH đang xử lý yêu cầu của bạn.', id);
    return ticketResult(id);
  }

  if ((isCustomer ? ticket.customer_id : ticket.assignee_id) !== actor.id) notFound();

  switch (action) {
    case 'messages': {
      const body = field(input.body, 'Nội dung');
      const visibility = input.visibility;
      if (!['PUBLIC', 'INTERNAL'].includes(visibility)) fail(400, 'Phạm vi hiển thị không hợp lệ.');
      if (isCustomer && visibility !== 'PUBLIC') forbidden();
      const key = field(input.clientMessageId, 'clientMessageId', 128);
      const previous = db.prepare('SELECT ticket_id, body, visibility FROM support_messages WHERE sender_id = ? AND client_message_id = ?').get(actor.id, key);
      if (previous) {
        if (previous.ticket_id !== id || previous.body !== body || previous.visibility !== visibility) keyConflict();
        return ok;
      }
      if (ticket.status === 'RESOLVED') conflict();
      const status = isCustomer && ticket.status === 'WAITING_CUSTOMER' ? 'IN_PROGRESS' : ticket.status;
      addMessage(db, id, actor.id, body, visibility, key, at);
      if (status !== ticket.status) setState(db, ticket, status);
      if (isOfficer && visibility === 'PUBLIC' && ticket.first_reply_at === null) {
        db.prepare('UPDATE support_tickets SET first_reply_at = ? WHERE id = ?').run(at, id);
      }
      const event = visibility === 'INTERNAL' ? 'NOTE' : 'REPLIED';
      addHistory(db, ticket, actor.id, event, at, { status, visibility });
      log(event, id);
      if (visibility === 'PUBLIC') notice(isCustomer ? ticket.assignee_id : ticket.customer_id, 'Tin nhắn hỗ trợ mới', 'Yêu cầu hỗ trợ có tin nhắn mới.', id);
      return ok;
    }
    case 'wait': {
      if (ticket.status === 'WAITING_CUSTOMER') return ticketResult(id);
      if (ticket.status !== 'IN_PROGRESS') conflict();
      const last = db.prepare("SELECT sender_id FROM support_messages WHERE ticket_id = ? AND visibility = 'PUBLIC' ORDER BY id DESC LIMIT 1").get(id);
      if (last?.sender_id !== actor.id) fail(409, 'Hãy gửi câu hỏi công khai trước khi chờ khách hàng.');
      setState(db, ticket, 'WAITING_CUSTOMER');
      addHistory(db, ticket, actor.id, 'WAITING', at, { status: 'WAITING_CUSTOMER' });
      log('WAITING', id);
      notice(ticket.customer_id, 'Đang chờ phản hồi', 'Vui lòng kiểm tra yêu cầu hỗ trợ của bạn.', id);
      return ticketResult(id);
    }
    case 'forward': {
      const category = input.category;
      if (!['APPRAISAL', 'TECHNICAL'].includes(category)) fail(400, 'Nhóm chuyển tiếp không hợp lệ.');
      const receiver = db.prepare('SELECT id FROM users WHERE id = ?').get(externalId(input.receiverId, 'Người nhận', fail));
      const reason = field(input.reason, 'Lý do chuyển tiếp', 1000);
      const body = field(input.body, 'Nội dung chuyển tiếp');
      const key = field(input.requestId, 'requestId', 128);
      const previous = db.prepare('SELECT * FROM support_forwards WHERE sender_id = ? AND request_id = ?').get(actor.id, key);
      if (previous) {
        if (previous.ticket_id !== id || previous.receiver_id !== receiver?.id || previous.category !== category || previous.reason !== reason || previous.body !== body) keyConflict();
        return ticketResult(id);
      }
      if (ticket.status !== 'IN_PROGRESS' || pending(db, id)) conflict();
      if (!receiver || !eligibleReceiver(db, ticket, receiver.id, category)) forbidden();
      const { id: forwardId } = db.prepare(`INSERT INTO support_forwards (ticket_id, sender_id, receiver_id, category, reason, body, request_id, at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`).get(id, actor.id, receiver.id, category, reason, body, key, at);
      setState(db, ticket, 'FORWARDED');
      addHistory(db, ticket, actor.id, 'FORWARDED', at, { status: 'FORWARDED', visibility: 'INTERNAL' });
      log('FORWARDED', id);
      notice(receiver.id, 'Yêu cầu chuyển tiếp mới', 'Có một lượt chuyển tiếp hỗ trợ gửi đến bạn.', `/forwarded/${forwardId}`);
      return ticketResult(id);
    }
    case 'resolve': {
      const reason = field(input.reason, 'Lý do giải quyết', 1000, true);
      if (ticket.status === 'RESOLVED') return ticketResult(id);
      if (!['IN_PROGRESS', 'WAITING_CUSTOMER'].includes(ticket.status) || pending(db, id)) conflict();
      if (!ticket.first_reply_at && !reason) fail(400, 'Cần có phản hồi công khai hoặc lý do giải quyết.');
      setState(db, ticket, 'RESOLVED');
      addHistory(db, ticket, actor.id, 'RESOLVED', at, { status: 'RESOLVED', reason });
      log('RESOLVED', id);
      notice(ticket.customer_id, 'Yêu cầu đã được giải quyết', 'Bạn có thể mở lại yêu cầu nếu vẫn cần hỗ trợ.', id);
      return ticketResult(id);
    }
    case 'reopen': {
      const reason = field(input.reason, 'Lý do mở lại', 1000, true);
      if (ticket.status !== 'RESOLVED') conflict();
      const assignee = activeUser(db, ticket.assignee_id, OFFICER)?.id ?? null;
      const status = assignee === null ? 'NEW' : 'IN_PROGRESS';
      setState(db, ticket, status, assignee);
      addHistory(db, ticket, actor.id, 'REOPENED', at, { status, assignee, reason });
      log('REOPENED', id);
      if (assignee === null) queueNotice();
      else notice(assignee, 'Yêu cầu đã được mở lại', 'Khách hàng đã mở lại một yêu cầu hỗ trợ.', id);
      return ticketResult(id);
    }
  }
}

export async function supportRoute(ctx) {
  const { db, path, method, body, json, fail, tx } = ctx;
  const root = path === '/api/support';
  const match = method === 'GET' ? /^\/api\/support\/(\d+)$/.exec(path)
    : method === 'POST' ? /^\/api\/support\/(\d+)\/(claim|messages|wait|forward|resolve|reopen)$/.exec(path)
      ?? /^\/api\/support\/forwarded\/(\d+)\/(respond|cancel)$/.exec(path) : null;
  if (!match && !(root && ['GET', 'POST'].includes(method))) return false;
  const actor = requireActor(ctx);
  const id = match ? Number(match[1]) : null;
  if (match && (!Number.isSafeInteger(id) || id < 1)) fail(404, 'Không tìm thấy yêu cầu hỗ trợ.');
  if (method === 'GET') return json(root ? listSupport(db, actor) : detailSupport(db, actor, id, fail));

  const action = root ? 'create' : match[2];
  const input = ['claim', 'wait'].includes(action) ? {} : await body();
  if (!input || typeof input !== 'object' || Array.isArray(input)) fail(400, 'Dữ liệu yêu cầu không hợp lệ.');
  let result;
  tx(() => {
    result = mutate(ctx, requireActor(ctx), id, action, input, now());
  });
  return json(result);
}

// Opt-in demo data. No accounts or loan records are created or modified here.
export function seedSupport(db) {
  const named = db.prepare('SELECT id, role FROM users WHERE username = ? AND role = ? AND active = 1');
  const customers = Array.from({ length: 6 }, (_, i) => named.get(`customer0${i + 1}`, CUSTOMER)).filter(Boolean);
  if (!customers.length) return;
  const officers = [named.get('qhkh01', OFFICER), named.get('qhkh02', OFFICER)].filter(Boolean);
  const admin = named.get('admin01', ADMIN);
  const activeApp = db.prepare(`SELECT a.id, a.assigned_to FROM applications a JOIN users u ON u.id = a.assigned_to
    WHERE a.customer_id = ? AND a.status IN (${sqlEnum(activeReview)}) AND u.role = 'APPRAISER' AND u.active = 1 ORDER BY a.id LIMIT 1`);
  const linked = customers.map(customer => ({ customer, app: activeApp.get(customer.id) })).find(({ app }) => app);
  const exists = db.prepare('SELECT 1 FROM support_tickets WHERE customer_id = ? AND request_id = ?');
  const examples = [
    ['PROCESS', 'Bắt đầu tạo hồ sơ như thế nào?', 'new'],
    ['DOCUMENT', 'Giấy tờ cho nhà có giấy chứng nhận', 'wait'],
    ['STATUS', 'Theo dõi tiến độ thẩm định', 'appraisal'],
    ['TECHNICAL', 'Không tải được màn hình hồ sơ', 'technical'],
    ['FINANCE', 'Tìm hiểu tỷ lệ trả nợ', 'resolve'],
    ['RESULT', 'Xem lại kết quả sơ bộ', 'reopen'],
    ['NEXT_STEP', 'Các bước sau tiền thẩm định', 'reply'],
    ['OTHER', 'Hướng dẫn sử dụng hệ thống', 'new'],
    ['DOCUMENT', 'Định dạng tệp được chấp nhận', 'resolve'],
    ['PROCESS', 'Lưu hồ sơ đang nhập', 'reply'],
    ['STATUS', 'Nhận thông báo cập nhật', 'wait'],
    ['TECHNICAL', 'Trang cập nhật bị gián đoạn', 'technical'],
  ];
  const ctx = { db, fail(status, message) { throw new Error(`${status}: ${message}`); }, notify() {}, audit() {} };
  db.exec('SAVEPOINT support_seed');
  try {
    for (const [i, [category, subject, flow]] of examples.entries()) {
      const app = flow === 'appraisal' ? linked?.app : undefined;
      const customer = app ? linked.customer : customers[i % customers.length];
      const officer = officers[i % officers.length];
      const key = `support-demo-v1-${i + 1}`;
      if (exists.get(customer.id, key)) continue;
      let clock = Date.now() - (examples.length - i) * 3_600_000;
      const step = (actor, id, action, input = {}) => mutate(ctx, actor, id, action, input, new Date(clock += 60_000).toISOString());
      const { ticket } = step(customer, null, 'create', { subject, category, body: `${subject}. Nhờ nhân viên hướng dẫn giúp.`, applicationId: app?.id, requestId: key });
      if (!officer || flow === 'new') continue;
      step(officer, ticket.id, 'claim');
      step(officer, ticket.id, 'messages', { body: 'QHKH đã tiếp nhận yêu cầu. Bạn có thể cho biết bước đang cần hỗ trợ không?', visibility: 'PUBLIC', clientMessageId: `${key}-reply` });
      if (flow === 'wait') step(officer, ticket.id, 'wait');
      if (flow === 'resolve' || flow === 'reopen') step(officer, ticket.id, 'resolve', { reason: 'Đã hướng dẫn khách hàng.' });
      if (flow === 'reopen') step(customer, ticket.id, 'reopen', { reason: 'Cần hướng dẫn thêm.' });
      if ((flow === 'technical' && admin) || (flow === 'appraisal' && app)) {
        step(officer, ticket.id, 'messages', { body: 'Cần xác minh với bộ phận phụ trách trước khi tư vấn.', visibility: 'INTERNAL', clientMessageId: `${key}-note` });
        step(officer, ticket.id, 'forward', { receiverId: app?.assigned_to ?? admin.id, category: app ? 'APPRAISAL' : 'TECHNICAL',
          reason: 'Cần hướng dẫn từ bộ phận phụ trách.', body: app ? 'Vui lòng xác nhận bước tiếp theo trong quy trình.' : 'Vui lòng kiểm tra lỗi tải màn hình.', requestId: `${key}-forward` });
      }
    }
    db.exec('RELEASE support_seed');
  } catch (error) {
    db.exec('ROLLBACK TO support_seed; RELEASE support_seed');
    throw error;
  }
}
