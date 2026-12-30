import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownUp, ArrowRight, Bell, Box, CalendarDays, Check, CheckCircle2, MessageCircle,
  ChevronDown, ChevronRight, CircleHelp, Clock3, HandHeart, LayoutDashboard,
  ListFilter, Package, Plus, Search, Settings2, ShieldCheck, ShoppingBag,
  Sparkles, Trash2, UserRound, X
} from 'lucide-react';

const STORAGE_KEY = 'shiguang-dorm-handoff-demo-v2';
const MESSAGE_KEY = 'shiguang-dorm-messages-v1';
const REPORT_DATE = '2027-01-07';
const REPORT_NEXT_DAY = '2027-01-08';
const PICKUP_DEADLINE = '2027-01-10';
const DEMO_SELLER = '周以安';
const DEMO_BUYER = '張同學';
const initialTimeSlots = [
  { time: '10:00–12:00', open: true, used: 2 },
  { time: '14:00–16:00', open: true, used: 4 },
  { time: '16:00–18:00', open: false, used: 0 }
];

const pics = {
  lamp: '/assets/product-lamp.jpg',
  chair: '/assets/product-chair.jpg',
  books: '/assets/product-books.jpg',
  fan: '/assets/product-fan.jpg'
};
const fallbackPic = '/assets/product-fallback.svg';

function imageForItem(item) {
  const seeded = initialItems.find(value => value.id === item.id);
  if (seeded) return seeded.img;
  if (item.name?.includes('循環扇')) return pics.fan;
  if (item.name?.includes('檯燈') || item.name?.includes('桌燈')) return pics.lamp;
  if (item.category === '書籍') return pics.books;
  if (item.category?.includes('家具')) return pics.chair;
  return pics.lamp;
}

function handleImageError(event) {
  const image = event.currentTarget;
  if (image.dataset.fallbackApplied === 'true') return;
  image.dataset.fallbackApplied = 'true';
  image.src = fallbackPic;
}

function safeOwner(item) {
  return item.seller || DEMO_SELLER;
}

const initialItems = [
  {
    id: 'DH-2408', name: '復古金屬檯燈', category: '生活用品', price: 280,
    buyer: '林同學', contact: 'lin.s•••@school.edu', date: REPORT_DATE, slot: '14:00–16:00',
    place: 'A 區・03 格', status: '待入庫確認', img: pics.lamp, days: 2, history: []
  },
  {
    id: 'DH-2407', name: '人體工學椅', category: '小型家具', price: 650,
    buyer: '陳同學', contact: 'chen.y•••@school.edu', date: REPORT_DATE, slot: '10:00–12:00',
    place: 'A 區・01 格', status: '暫存中', img: pics.chair, days: 4, history: []
  },
  {
    id: 'DH-2406', name: '微積分原文書', category: '書籍', price: 150,
    buyer: '王同學', contact: 'wang.t•••@school.edu', date: REPORT_DATE, slot: '14:00–16:00',
    place: 'A 區・02 格', status: '等待取件', img: pics.books, days: 1, history: []
  },
  {
    id: 'DH-2405', name: '桌上循環扇', category: '生活用品', price: 200,
    buyer: '張同學', contact: 'chang.l•••@school.edu', date: '2026-12-22', slot: '16:00–18:00',
    place: 'A 區・04 格', status: '待通知雙方', img: pics.fan, days: 0,
    overdueCase: true, notified: false, notifiedBuyer: false, notifiedSeller: false, notifications: [],
    buyerDecision: '', newPickupDate: '', newPickupSlot: '', returnRequestedBy: '',
    handlingMethod: '', processingRecord: '', overdueStep: '待通知雙方', overdueReason: '超過原取件期限，尚未完成取件。', history: [
      { time: '展示案例', text: '買家超過原取件期限，案件進入逾時處理。' }
    ]
  },
  { id: 'DH-2404', name: '木質筆電架', category: '生活用品', price: 180, buyer: '', contact: '透過平台訊息聯絡', date: '', slot: '', place: '面交或住宿組暫存', status: '上架中', img: pics.lamp, days: 0, seller: DEMO_SELLER, history: [] }
];

const nav = {
  seller: [
    ['總覽', 'home', LayoutDashboard], ['交接案件', 'cases', Package], ['案件訊息', 'messages', MessageCircle], ['登記交件', 'new', Plus]
  ],
  buyer: [
    ['我的取件', 'home', LayoutDashboard], ['商品瀏覽', 'market', ShoppingBag], ['交接進度', 'cases', ArrowDownUp], ['案件訊息', 'messages', MessageCircle], ['逾時處理', 'overdue', Clock3]
  ],
  admin: [
    ['管理總覽', 'home', LayoutDashboard], ['交接案件', 'cases', Package],
    ['逾時處理', 'overdue', Clock3], ['案件訊息', 'messages', MessageCircle], ['空間與時段', 'space', Settings2]
  ]
};

const roleInfo = {
  seller: ['賣家', 'SELLER', '提交交件預約並追蹤物品入庫進度'],
  buyer: ['買家', 'BUYER', '掌握取件安排、逾時通知與交接進度'],
  admin: ['住宿組管理者', 'DORM TEAM', '管理暫存空間、交接案件與逾時處理']
};

const completedStatuses = ['已完成', '已取回物品', '已完成處理', '賣家已取回'];

function migrateItem(item) {
  const parsedDate = normalizeDate(item.date, 2026);
  const needsFreshDemoDate = !item.overdueCase && !completedStatuses.includes(item.status) && parsedDate && parsedDate < REPORT_DATE;
  const parsedPickupDate = normalizeDate(item.newPickupDate, 2026);
  const needsFreshRebooking = item.overdueCase && ['買家已重新預約', '已補約取件'].includes(item.status) && !completedStatuses.includes(item.status) && parsedPickupDate && parsedPickupDate < REPORT_DATE;
  const next = { ...item, date: needsFreshDemoDate ? REPORT_DATE : parsedDate || item.date, newPickupDate: needsFreshRebooking ? REPORT_NEXT_DAY : parsedPickupDate || item.newPickupDate, img: imageForItem(item), isTestData: item.id === 'DH-2409' || Boolean(item.isTestData) };
  if (!item.overdueCase) return next;
  let status = item.status;
  if (status === '逾時待處理') status = item.notified ? '等待買家處理' : '待通知雙方';
  if (status === '已補約取件') status = '買家已重新預約';
  if (status === '待買家取回') status = '待住宿組確認取回';
  if (status === '待住宿組處理') status = '待最終處理';
  if (status === '已取回物品' || status === '已完成處理') status = '已完成';
  const notifiedBuyer = item.notifiedBuyer ?? Boolean(item.notified);
  const notifiedSeller = item.notifiedSeller ?? Boolean(item.notified);
  const legacyNotices = item.notified && !item.notifications?.length
    ? ['buyer', 'seller'].map(audience => ({ id: `${item.id}-${audience}-legacy`, audience, message: '住宿組已通知此逾時案件，請查看後續安排。', time: '既有通知', unread: true }))
    : [];
  return {
    ...next,
    status,
    overdueStep: status === '等待買家處理' ? '等待買家處理' : item.overdueStep,
    notified: notifiedBuyer && notifiedSeller,
    notifiedBuyer,
    notifiedSeller,
    notifications: Array.isArray(item.notifications) && item.notifications.length ? item.notifications : legacyNotices,
    returnRequestedBy: item.returnRequestedBy || (item.buyerDecision === '取回物品' ? 'buyer-legacy' : ''),
    overdueReason: item.overdueReason || '超過原取件期限，尚未完成取件。'
  };
}

function loadItems() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return initialItems;
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed) || !parsed.length) return initialItems;
    const savedItems = parsed.map(migrateItem);
    return [...savedItems, ...initialItems.filter(seed => !savedItems.some(item => item.id === seed.id))];
  } catch {
    return initialItems;
  }
}

function loadMessages() {
  try {
    const parsed = JSON.parse(localStorage.getItem(MESSAGE_KEY) || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).map(([caseId, entries]) => [caseId,
      Array.isArray(entries) ? entries.filter(entry => entry && typeof entry === 'object' && typeof entry.text === 'string')
        .map((entry, index) => ({
          id: typeof entry.id === 'string' ? entry.id : `${caseId}-saved-${index}`,
          sender: typeof entry.sender === 'string' ? entry.sender : '平台使用者',
          role: ['seller', 'buyer', 'admin'].includes(entry.role) ? entry.role : 'admin',
          text: entry.text,
          time: typeof entry.time === 'string' ? entry.time : '既有訊息'
        })) : []
    ]));
  } catch {
    return {};
  }
}

function normalizeDate(value, legacyYear = 2026) {
  if (typeof value !== 'string' || !value.trim()) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const legacy = value.match(/^(\d{1,2})\/(\d{1,2})$/);
  if (legacy) return `${legacyYear}-${legacy[1].padStart(2, '0')}-${legacy[2].padStart(2, '0')}`;
  return '';
}

function formatDate(value) {
  const normalized = normalizeDate(value, 2026);
  if (!normalized) return value || '';
  return normalized.replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$1/$2/$3');
}

function formatWeekday(value) {
  const normalized = normalizeDate(value, 2027);
  if (!normalized) return '';
  const [year, month, day] = normalized.split('-').map(Number);
  const weekday = new Intl.DateTimeFormat('zh-TW', { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, day)));
  return `${formatDate(normalized)}（${weekday}）`;
}

function nowLabel() {
  const time = new Intl.DateTimeFormat('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
  return `${formatDate(REPORT_DATE)} ${time}`;
}

function isOverdueActive(item) {
  return Boolean(item.overdueCase) && !completedStatuses.includes(item.status);
}

function notificationStatus(item, audience) {
  if (!(audience === 'buyer' ? item.notifiedBuyer : audience === 'seller' ? item.notifiedSeller : true)) return '尚未通知';
  const last = (item.notifications || []).filter(value => value.audience === audience).at(-1);
  return last?.unread ? '已通知・未讀' : '已通知・已讀';
}

function statusTone(status) {
  if (['待通知雙方', '賣家申請取回', '待住宿組確認取回', '待最終處理', '逾時待處理', '待住宿組處理'].includes(status)) return 'red';
  if (['暫存中', '已取回物品', '已完成處理', '賣家已取回', '已完成'].includes(status)) return 'green';
  if (['等待買家處理', '買家已重新預約', '買家同意捐贈／回收', '等待取件', '待買家取回', '已補約取件'].includes(status)) return 'amber';
  return 'blue';
}

function Tag({ children, tone }) {
  return <span className={`tag ${tone || 'blue'}`}><i />{children}</span>;
}

function Button({ children, onClick, kind = 'primary', icon: Icon, disabled = false, type = 'button' }) {
  return <button type={type} disabled={disabled} className={`btn ${kind}`} onClick={onClick}>
    {Icon && <Icon size={16} />} {children}
  </button>;
}

function Product({ item, compact = false, onOpen }) {
  return <button type="button" className={`product ${compact ? 'compact' : ''}`} onClick={onOpen} aria-label={`查看${item.name}案件詳情`}>
    <img src={item.img || fallbackPic} alt={item.name} onError={handleImageError} />
    <div className="product-copy">
      <span className="muted tiny">{item.category}　·　NT$ {item.price}</span>
      <b>{item.name}</b>
      <span className="muted tiny">案件編號 {item.id}</span>
    </div>
    <Tag tone={statusTone(item.status)}>{item.status}</Tag>
  </button>;
}

function App() {
  const [role, setRole] = useState('seller');
  const [page, setPage] = useState('home');
  const [items, setItems] = useState(loadItems);
  const [modal, setModal] = useState('');
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [schoolMenu, setSchoolMenu] = useState(false);
  const [school, setSchool] = useState(0);
  const [accountMenu, setAccountMenu] = useState(false);
  const [timeSlots, setTimeSlots] = useState(initialTimeSlots);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [focusedCaseId, setFocusedCaseId] = useState('');
  const [focusedConversationId, setFocusedConversationId] = useState('');
  const [messages, setMessages] = useState(loadMessages);
  const [marketCategory, setMarketCategory] = useState('全部分類');
  const [marketStatus, setMarketStatus] = useState('可預約');
  const [signedIn, setSignedIn] = useState(() => localStorage.getItem('shiguang-demo-signed-in') === 'yes');

  const schools = [
    { name: '青禾大學', dorm: '晨曦宿舍・展示校區', mark: '青' },
    { name: '松嶺學院', dorm: '松苑宿舍・展示校區', mark: '松' },
    { name: '海風科技大學', dorm: '海棠宿舍・展示校區', mark: '海' }
  ];

  const info = roleInfo[role];
  const scopedItems = useMemo(() => {
    if (role === 'admin') return items;
    if (role === 'buyer') return items.filter(item => item.buyer === DEMO_BUYER);
    return items.filter(item => safeOwner(item) === DEMO_SELLER && item.status !== '上架中');
  }, [items, role]);
  const notificationsForRole = useMemo(() => scopedItems.flatMap(item => (item.notifications || [])
    .filter(notification => notification.audience === role)
    .map(notification => ({ ...notification, itemId: item.id, itemName: item.name }))), [role, scopedItems]);
  const unreadCount = notificationsForRole.filter(notification => notification.unread).length;
  const occupiedSlotNumbers = new Set(items
    .filter(item => !completedStatuses.includes(item.status) && item.status !== '上架中')
    .map(item => Number(item.place?.match(/A\s*區・(\d{2}) 格/)?.[1]))
    .filter(number => Number.isInteger(number) && number >= 1 && number <= 10));
  const availableSlots = Math.max(0, 10 - occupiedSlotNumbers.size);
  const activeItems = useMemo(() => scopedItems.filter(item =>
    `${item.name} ${item.id} ${item.buyer} ${item.status} ${item.buyerDecision || ''}`.toLowerCase().includes(query.toLowerCase())
  ), [scopedItems, query]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch { /* local preview may disable storage */ }
  }, [items]);
  useEffect(() => { try { localStorage.setItem(MESSAGE_KEY, JSON.stringify(messages)); } catch { /* local preview may disable storage */ } }, [messages]);
  useEffect(() => { if (signedIn && !localStorage.getItem('shiguang-demo-guide-done')) setModal(current => current || 'onboarding'); }, [signedIn]);

  useEffect(() => {
    if (!modal) return undefined;
    const handleKey = event => { if (event.key === 'Escape') setModal(''); };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [modal]);

  const go = target => { setPage(target); setNotice(''); setQuery(''); setSchoolMenu(false); setAccountMenu(false); setNotificationOpen(false); if (target !== 'overdue') setFocusedCaseId(''); };
  const updateItem = (id, patch, message, audiences = []) => {
    setItems(current => current.map(item => {
      if (item.id !== id) return item;
      const text = message || `案件狀態更新為：${patch.status || item.status}`;
      const notifications = audiences.map(audience => ({
        id: `${id}-${audience}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        audience, message: text, time: nowLabel(), unread: true
      }));
      return {
        ...item,
        ...patch,
        notifiedBuyer: patch.notifiedBuyer ?? (audiences.includes('buyer') || item.notifiedBuyer),
        notifiedSeller: patch.notifiedSeller ?? (audiences.includes('seller') || item.notifiedSeller),
        notified: patch.notified ?? ((audiences.includes('buyer') || item.notifiedBuyer) && (audiences.includes('seller') || item.notifiedSeller)),
        notifications: [...(item.notifications || []), ...notifications],
        history: [...(item.history || []), { time: nowLabel(), text }]
      };
    }));
    setModal('');
    setNotice(message || `案件 ${id} 已更新。`);
  };

  const notifyRecipients = (id, recipients) => {
    if (role !== 'admin') return;
    const current = items.find(item => item.id === id);
    if (!current || !current.overdueCase || !isOverdueActive(current)) return;
    const message = `${current.id} 逾時案件通知：${current.name} 原取件安排 ${formatDate(current.date)} ${current.slot} 已逾期，請查看案件並回覆後續安排。`;
    const nextBuyerNotified = current.notifiedBuyer || recipients.includes('buyer');
    const nextSellerNotified = current.notifiedSeller || recipients.includes('seller');
    const nextStatus = nextBuyerNotified && nextSellerNotified && current.status === '待通知雙方' ? '等待買家處理' : current.status;
    updateItem(id, {
      notifiedBuyer: nextBuyerNotified,
      notifiedSeller: nextSellerNotified,
      notified: nextBuyerNotified && nextSellerNotified,
      status: nextStatus,
      overdueStep: nextStatus === '等待買家處理' ? '等待買家處理' : current.overdueStep
    }, recipients.length === 2 ? '已在系統內通知買家與賣家。' : `已在系統內通知${recipients[0] === 'buyer' ? '買家' : '賣家'}。`, recipients);
  };

  const notifyBuyerPickup = id => {
    if (role !== 'admin') return;
    const item = items.find(value => value.id === id);
    if (!item || item.status !== '暫存中') { setNotice('通知未送出：案件目前不是已入庫狀態。'); return; }
    updateItem(id, { status: '等待取件' }, `住宿組已通知買家於 ${formatDate(item.date)} ${item.slot} 取件。`, ['buyer']);
  };

  const reschedulePickup = (id, date, slot) => {
    const item = items.find(value => value.id === id);
    const validSlot = timeSlots.some(value => value.open && value.time === slot);
    if (role !== 'buyer' || item?.buyer !== DEMO_BUYER || item.status !== '等待買家處理' || !item.notifiedBuyer || !date || date < REPORT_DATE || !validSlot) {
      setNotice('重新預約未完成：請選擇 2027/01/07 之後的日期與住宿組開放時段。');
      return;
    }
    updateItem(id, {
    status: '買家已重新預約', overdueStep: '買家已重新預約', buyerDecision: '重新預約取件',
    newPickupDate: date, newPickupSlot: slot
    }, `買家已重新預約 ${formatDate(date)} ${slot} 取件。`, ['seller']);
  };

  const requestSellerReturn = id => {
    const item = items.find(value => value.id === id);
    if (role !== 'seller' || !item || safeOwner(item) !== DEMO_SELLER || item.status !== '等待買家處理' || !item.notifiedSeller || item.buyerDecision) {
      setNotice('取回申請未送出：請確認案件屬於目前賣家且住宿組已通知。');
      return;
    }
    updateItem(id, {
      status: '待住宿組確認取回', overdueStep: '賣家申請取回，待住宿組確認',
      returnRequestedBy: 'seller', sellerReturnRequestedAt: nowLabel()
    }, '賣家已申請取回物品，待住宿組確認。', ['admin']);
  };

  const consentDisposal = id => {
    const item = items.find(value => value.id === id);
    if (role !== 'buyer' || !item || item.buyer !== DEMO_BUYER || item.status !== '等待買家處理' || !item.notifiedBuyer) {
      setNotice('後續處理未送出：請確認案件屬於目前買家且住宿組已通知。');
      return;
    }
    updateItem(id, {
      status: '買家同意捐贈／回收', overdueStep: '買家同意捐贈／回收', buyerDecision: '買家同意捐贈／回收', buyerConsentAt: nowLabel()
    }, '買家已同意不再取回物品，等待住宿組安排捐贈或回收。', ['seller', 'admin']);
  };

  const startFinalProcessing = id => {
    const item = items.find(value => value.id === id);
    if (role !== 'admin' || item?.status !== '買家同意捐贈／回收' || item.buyerDecision !== '買家同意捐贈／回收') return;
    updateItem(id, { status: '待最終處理', overdueStep: '待最終處理' }, '住宿組已確認買家同意，開始記錄最終處理。');
  };

  const confirmSellerReturn = id => {
    const item = items.find(value => value.id === id);
    if (role !== 'admin' || item?.status !== '待住宿組確認取回' || item.returnRequestedBy !== 'seller') return;
    updateItem(id, {
      status: '賣家已取回', overdueStep: '已完成', place: '已由賣家取回', completedAt: nowLabel()
    }, '住宿組已確認賣家實際取回物品，案件完成。', ['buyer']);
  };

  const finalizeDisposal = (id, method, record) => {
    const item = items.find(value => value.id === id);
    if (role !== 'admin' || item?.status !== '待最終處理' || item.buyerDecision !== '買家同意捐贈／回收' || !record.trim()) return;
    updateItem(id, {
    status: '已完成', overdueStep: '已完成', handlingMethod: method,
    processingRecord: record.trim(), place: method === '捐贈' ? '已完成捐贈' : '已完成回收', completedAt: nowLabel()
    }, `住宿組已完成${method}並記錄處理結果。`, ['seller', 'buyer']);
  };

  const completeRescheduledPickup = id => {
    const item = items.find(value => value.id === id);
    if (role !== 'buyer' || !item || item.buyer !== DEMO_BUYER || item.status !== '買家已重新預約') {
      setNotice('取件確認未完成：請確認案件屬於目前買家且已重新預約。');
      return;
    }
    updateItem(id, {
      status: '已完成', overdueStep: '已完成', place: '已完成取件', completedAt: nowLabel()
    }, '買家已確認完成補約取件，案件完成。', ['seller', 'admin']);
  };

  const resetOverdueDemo = () => {
    const original = initialItems.find(item => item.id === 'DH-2405');
    setItems(current => current.map(item => item.id === 'DH-2405' ? { ...original, history: [...original.history] } : item));
    setNotice('DH-2405 逾時展示案件已重設，可以重新演示。');
  };

  const createItem = form => {
    if (role !== 'seller' || !form.date || form.date < REPORT_DATE || !timeSlots.some(value => value.open && value.time === form.slot) || availableSlots === 0) {
      setNotice('交件預約未送出：請確認日期、開放時段與暫存空位。');
      return;
    }
    const existingIds = items.map(item => Number(item.id.replace('DH-', ''))).filter(Number.isFinite);
    const id = `DH-${Math.max(2408, ...existingIds) + 1}`;
    const categoryImages = imageForItem(form);
    setItems(current => [{
      id, ...form, seller: DEMO_SELLER, img: categoryImages, status: '待入庫確認', place: '待住宿組安排', days: 2,
      isTestData: id === 'DH-2409',
      history: [{ time: nowLabel(), text: '賣家已提交交件預約，等待住宿組確認。' }]
    }, ...current]);
    setPage('cases');
    setQuery('');
    setSchoolMenu(false);
    setAccountMenu(false);
    setNotice('交件資料已送出，等待住宿組確認。');
  };

  const reserveItem = id => {
    if (role !== 'buyer') { setNotice('目前角色無法預約商品，請切換至買家視角。'); return false; }
    const item = items.find(value => value.id === id);
    if (!item || item.status !== '上架中' || item.buyer) { setNotice('預約未成功：商品已不在上架狀態或已有人預約。'); return false; }
    updateItem(id, { buyer: DEMO_BUYER, contact: '透過平台案件訊息聯絡', status: '待入庫確認', place: '待住宿組安排', reservationDate: REPORT_DATE, pickupDeadline: PICKUP_DEADLINE, date: REPORT_NEXT_DAY, slot: '14:00–16:00' }, `買家於 ${formatDate(REPORT_DATE)} 預約，取件安排為 ${formatDate(REPORT_NEXT_DAY)} 14:00–16:00，等待住宿組確認。`, ['seller', 'admin']);
    setFocusedConversationId(id);
    setPage('messages');
    return true;
  };
  const sendMessage = (id, text) => {
    if (!id || !text.trim()) return;
    const caseItem = items.find(item => item.id === id);
    if (!caseItem || (role === 'seller' && safeOwner(caseItem) !== DEMO_SELLER) || (role === 'buyer' && caseItem.buyer !== DEMO_BUYER)) return;
    const sender = role === 'seller' ? DEMO_SELLER : role === 'buyer' ? DEMO_BUYER : '住宿組';
    setMessages(current => ({ ...current, [id]: [...(current[id] || []), { id: `${Date.now()}-${Math.random()}`, sender, role, text: text.trim(), time: nowLabel() }] }));
  };

  const openDetail = id => setModal(`detail:${id}`);
  const currentOverdueItems = scopedItems.filter(item => item.overdueCase && (!focusedCaseId || item.id === focusedCaseId));
  const toggleTimeSlot = index => setTimeSlots(current => current.map((value, itemIndex) => itemIndex === index ? { ...value, open: !value.open } : value));
  const deleteTestCase = id => {
    if (role !== 'admin' || id !== 'DH-2409' || !items.some(item => item.id === 'DH-2409' && item.isTestData)) return;
    setItems(current => current.filter(item => !(item.id === 'DH-2409' && item.isTestData)));
    setModal('');
    setNotice('展示測試案件 DH-2409 已刪除，案件與暫存數量已更新。');
  };
  const openNotification = notification => {
    const target = items.find(item => item.id === notification.itemId);
    setItems(current => current.map(item => item.id !== notification.itemId ? item : {
      ...item,
      notifications: (item.notifications || []).map(value => value.id === notification.id ? { ...value, unread: false, readAt: nowLabel() } : value)
    }));
    if (target?.overdueCase) {
      setFocusedCaseId(notification.itemId);
      setPage('overdue');
    } else {
      setFocusedCaseId('');
      setPage('cases');
      setModal(`detail:${notification.itemId}`);
    }
    setQuery('');
    setNotice('已開啟此案件的系統內通知。');
    setNotificationOpen(false);
  };

  if (!signedIn) return <LoginScreen onLogin={(nextRole) => { setRole(nextRole); setSignedIn(true); localStorage.setItem('shiguang-demo-signed-in', 'yes'); }} />;
  return <div className="app-shell">
    <aside className="sidebar">
      <button className="brand" onClick={() => go('home')} aria-label="返回首頁">
        <div className="brand-mark"><Box size={20} /></div>
        <div><strong>拾光</strong><small>DORM HANDOFF</small></div>
      </button>
      <div className="school-wrap">
        <button className="dorm-chip" onClick={() => setSchoolMenu(value => !value)} aria-expanded={schoolMenu}>
          <div className="campus">{schools[school].mark}</div>
          <div><b>{schools[school].name}</b><small>{schools[school].dorm}</small></div>
          <ChevronDown size={15} />
        </button>
        {schoolMenu && <div className="school-menu">
          <small>展示校區資料</small>
          {schools.map((campus, index) => <button key={campus.name} className={school === index ? 'active' : ''} onClick={() => {
            setSchool(index); setSchoolMenu(false); setNotice(`已切換至${campus.name}（模擬校區）`);
          }}><span>{campus.mark}</span><b>{campus.name}</b>{school === index && <Check size={14} />}</button>)}
          <p>校區名稱為前端展示用模擬資料。</p>
        </div>}
      </div>
      <div className="side-label">工作空間</div>
      <div className="nav-list">
        {nav[role].map(([label, id, Icon]) => <button key={id} className={`nav-item ${page === id ? 'selected' : ''}`} onClick={() => go(id)}>
          <Icon size={18} /><span>{label}</span>
          {id === 'overdue' && currentOverdueItems.some(isOverdueActive) && <em>{currentOverdueItems.filter(isOverdueActive).length}</em>}
        </button>)}
      </div>
      <div className="side-note">
        <div className="note-icon"><Sparkles size={17} /></div><b>交接更從容</b>
        <p>讓離宿與入住的時間差，交給更妥善的安排。</p>
        <button onClick={() => setModal('guide')}>查看流程 <ArrowRight size={14} /></button>
      </div>
      <div className="profile-wrap">
        <div className="profile">
          <div className="avatar">{role === 'seller' ? '周' : role === 'buyer' ? '張' : '宿'}</div>
          <div><b>{role === 'seller' ? '周以安 同學' : role === 'buyer' ? '張同學' : '住宿組值班人員'}</b><small>{info[1]} · {role === 'admin' ? '管理端' : '學生端'}</small></div>
          <button className="icon-btn" onClick={() => setAccountMenu(value => !value)} aria-label="開啟帳號選單" aria-expanded={accountMenu}><ChevronDown size={16} /></button>
        </div>
        {accountMenu && <div className="account-menu">
          <b>{role === 'seller' ? '周以安 同學' : role === 'buyer' ? '張同學' : '住宿組值班人員'}</b>
          <span>目前展示角色：{info[0]}</span>
          <button onClick={() => { setAccountMenu(false); setNotice('帳號資訊為展示用資料，沒有連結正式會員系統。'); }}><UserRound size={14} />展示帳號資訊</button>
          <button onClick={() => { setAccountMenu(false); setNotice('目前使用前端展示模式，無需登入。'); }}><CircleHelp size={14} />關於展示模式</button>
        </div>}
      </div>
    </aside>

    <main className="main">
      <header className="topbar">
        <button className="crumb home-crumb" onClick={() => go('home')}><span>拾光服務平台</span><ChevronRight size={14} /><b>{nav[role].find(entry => entry[1] === page)?.[0] || '案件詳情'}</b></button>
        <div className="top-actions">
          <div className="mobile-school-wrap"><button className="mobile-school" onClick={() => setSchoolMenu(value => !value)} aria-label="切換展示校區" aria-expanded={schoolMenu}>{schools[school].mark}<ChevronDown size={12} /></button>
            {schoolMenu && <div className="school-menu mobile-school-menu"><small>展示校區資料</small>{schools.map((campus, index) => <button key={campus.name} className={school === index ? 'active' : ''} onClick={() => { setSchool(index); setSchoolMenu(false); setNotice(`已切換至${campus.name}（模擬校區）`); }}><span>{campus.mark}</span><b>{campus.name}</b>{school === index && <Check size={14} />}</button>)}<p>校區名稱為前端展示用模擬資料。</p></div>}
          </div>
          <label className="role-picker"><UserRound size={15} />
            <select value={role} onChange={event => { setRole(event.target.value); setPage('home'); setQuery(''); setNotice('已切換展示角色。'); }} aria-label="切換展示角色">
              <option value="seller">賣家視角</option><option value="buyer">買家視角</option><option value="admin">住宿組管理者視角</option>
            </select><ChevronDown size={14} />
          </label>
          <div className="notification-wrap">
            <button className="icon-btn bell" onClick={() => setNotificationOpen(value => !value)} aria-label={`系統內通知${unreadCount ? `，${unreadCount} 則未讀` : ''}`} aria-expanded={notificationOpen}>
              <Bell size={18} />{unreadCount > 0 && <span className="notification-count">{unreadCount}</span>}
            </button>
            {notificationOpen && <div className="notification-popover">
              <div className="notification-popover-head"><b>系統內通知</b><span>{unreadCount} 則未讀</span></div>
              {notificationsForRole.length ? notificationsForRole.slice().reverse().map(notification => <button key={notification.id} className={`notification-entry ${notification.unread ? 'unread' : ''}`} onClick={() => openNotification(notification)}>
                <span className="notification-entry-dot" /><span><b>{notification.itemId}・{notification.itemName}</b><small>{notification.message}</small><time>{notification.time}</time></span>
              </button>) : <p className="notification-empty">目前沒有系統內通知</p>}
              <small className="notification-footnote">不會發送 Email 或簡訊。</small>
            </div>}
          </div>
          <button className="top-avatar" onClick={() => setAccountMenu(value => !value)} aria-label="開啟展示帳號選單" aria-expanded={accountMenu}>{role === 'seller' ? '周' : role === 'buyer' ? '張' : '宿'}</button>
          {accountMenu && <div className="mobile-account-menu"><b>{role === 'seller' ? '周以安 同學' : role === 'buyer' ? '張同學' : '住宿組值班人員'}</b><span>目前展示角色：{info[0]}</span><button onClick={() => { setAccountMenu(false); setNotice('帳號資訊為展示用資料，沒有連結正式會員系統。'); }}><UserRound size={14} />展示帳號資訊</button><button onClick={() => { setAccountMenu(false); setNotice('目前使用前端展示模式，無需登入。'); }}><CircleHelp size={14} />關於展示模式</button></div>}
        </div>
      </header>

      <div className="content">
        <div className="greeting">
          <div>
            <div className="eyebrow">{role === 'admin' ? 'DORM OPERATIONS' : role === 'buyer' ? 'YOUR PICKUP SPACE' : 'YOUR HANDOFF SPACE'} <span>·</span> {info[0]}專區</div>
            <h1>{page === 'home'
              ? role === 'seller' ? '把交接安排好，離宿更輕鬆。' : role === 'buyer' ? '你的物品，已安排妥當。' : '每一件交接，都清楚在掌握。'
              : page === 'new' ? '登記一件交接物品'
                : page === 'overdue' ? (role === 'buyer' ? '逾時案件與後續安排' : '逾時案件處理')
                  : page === 'space' ? '暫存空間與開放時段' : '交接案件管理'}</h1>
            <p>{page === 'home' ? info[2] : '以下資訊為前端展示用模擬資料，供專題操作展示。'}</p>
          </div>
          {role === 'seller' && page !== 'new' && <Button icon={Plus} onClick={() => go('new')}>登記交件</Button>}
        </div>

        {notice && <div className="toast"><CheckCircle2 size={17} />{notice}<button onClick={() => setNotice('')} aria-label="關閉通知"><X size={15} /></button></div>}

        {page === 'new'
          ? <NewForm onCancel={() => go('home')} onSubmit={createItem} availableSlots={availableSlots} timeSlots={timeSlots} />
          : page === 'space'
            ? <SpacePage items={items} onUpdate={updateItem} onOpen={openDetail} onNotice={setNotice} timeSlots={timeSlots} onToggleTimeSlot={toggleTimeSlot} occupiedSlots={10 - availableSlots} availableSlots={availableSlots} />
            : page === 'overdue'
              ? <OverduePage
                  role={role} items={currentOverdueItems} onNotify={(id) => notifyRecipients(id, ['buyer', 'seller'])}
                  onNotifyRecipient={notifyRecipients} onRequestSellerReturn={requestSellerReturn}
                  onReschedule={id => setModal(`reschedule:${id}`)}
                  onRetrieve={id => setModal(`seller-return:${id}`)}
                  onConsent={id => setModal(`consent:${id}`)}
                  onConfirmReturn={confirmSellerReturn} onFinalize={finalizeDisposal} onStartFinalProcessing={startFinalProcessing}
                  onCompletePickup={completeRescheduledPickup} onOpenDetail={openDetail}
                  onReset={() => setModal('reset-overdue')}
                />
              : page === 'market' && role === 'buyer'
                ? <MarketPage items={items} category={marketCategory} setCategory={setMarketCategory} status={marketStatus} setStatus={setMarketStatus} onOpen={openDetail} onReserve={reserveItem} />
                : page === 'messages'
                ? <MessagesPage role={role} items={scopedItems.filter(item => item.buyer || item.status !== '上架中')} messages={messages} initialItemId={focusedConversationId} onSend={sendMessage} onOpen={openDetail} />
              : page === 'cases'
                ? <CasesPage role={role} items={activeItems} query={query} setQuery={setQuery} update={updateItem} onNotifyBuyer={notifyBuyerPickup} setModal={setModal} setPage={go} />
                : <Dashboard role={role} items={scopedItems} setPage={go} setModal={setModal} openOverdue={id => { setFocusedCaseId(id); setPage('overdue'); }} school={schools[school]} occupiedSlots={10 - availableSlots} />}
      </div>
    </main>

    {modal && <Modal
      name={modal} close={() => setModal('')} items={role === 'buyer' ? items : scopedItems} role={role} update={updateItem} setPage={go} timeSlots={timeSlots}
      onReschedule={reschedulePickup} onRetrieve={requestSellerReturn} onConsent={consentDisposal}
      onCompletePickup={completeRescheduledPickup} onReset={resetOverdueDemo}
      onOpenReschedule={id => setModal(`reschedule:${id}`)} onOpenConsent={id => setModal(`consent:${id}`)}
      onNotifyRecipients={notifyRecipients} onNotifyBuyer={notifyBuyerPickup}
      onConfirmSellerReturn={confirmSellerReturn} onFinalize={finalizeDisposal} onDeleteTest={deleteTestCase}
      onOpenDeleteTest={id => setModal(`delete-test:${id}`)}
      onStartFinalProcessing={startFinalProcessing} onReserve={reserveItem}
    />}
    <nav className="mobile-nav" aria-label="主要導覽">
      {nav[role].map(([label, id, Icon]) => <button key={id} className={page === id ? 'selected' : ''} onClick={() => go(id)}><Icon size={18} /><span>{label}</span></button>)}
    </nav>
  </div>;
}

function MarketPage({ items, category, setCategory, status, setStatus, onOpen, onReserve }) {
  const categories = ['全部分類', ...new Set(items.map(item => item.category).filter(Boolean))];
  const visible = items.filter(item => (category === '全部分類' || item.category === category) && (status === '全部狀態' || (status === '可預約' ? item.status === '上架中' : item.status !== '上架中')));
  return <section className="panel market-panel"><div className="panel-head"><div><h3>校園好物</h3><p>查看商品資訊，預約後會建立專屬交接案件</p></div><ShoppingBag size={20} /></div>
    <div className="market-filters"><label>分類<select value={category} onChange={event => setCategory(event.target.value)}>{categories.map(value => <option key={value}>{value}</option>)}</select></label><label>狀態<select value={status} onChange={event => setStatus(event.target.value)}><option>可預約</option><option>全部狀態</option><option>已預約或交接中</option></select></label></div>
    <div className="market-grid">{visible.map(item => <article className="market-card" key={item.id}><button className="market-image" onClick={() => onOpen(item.id)}><img src={item.img || fallbackPic} alt={item.name} onError={handleImageError} /><Tag tone={statusTone(item.status)}>{item.status}</Tag></button><div className="market-card-copy"><small>{item.category} · {item.id}</small><h3>{item.name}</h3><p>賣家：{safeOwner(item)}</p><strong>NT$ {item.price}</strong><div className="market-card-actions"><Button kind="outline" onClick={() => onOpen(item.id)}>商品詳情</Button><Button disabled={item.status !== '上架中' || Boolean(item.buyer)} onClick={() => onReserve(item.id)}>{item.status === '上架中' ? '預約商品' : '目前不可預約'}</Button></div></div></article>)}</div>
    {!visible.length && <p className="notification-empty">目前沒有符合條件的商品。</p>}
  </section>;
}

function LoginScreen({ onLogin }) {
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('buyer');
  return <main className="login-screen"><section className="login-card"><div className="login-brand"><span><Box size={23} /></span><div><b>拾光宿舍交接平台</b><small>DORM HANDOFF</small></div></div><span className="eyebrow">CAMPUS SECONDHAND HANDOFF</span><h1>讓好物，安心交接。</h1><p>連結校園二手交易與宿舍暫存流程，讓每次交接都有清楚的下一步。</p><form onSubmit={event => { event.preventDefault(); onLogin(role); }}><label>學號或使用者<input required value={account} onChange={event => setAccount(event.target.value)} placeholder="輸入展示用帳號" /></label><label>密碼<input required type="password" value={password} onChange={event => setPassword(event.target.value)} placeholder="任意輸入即可登入" /></label><label>登入展示角色<select value={role} onChange={event => setRole(event.target.value)}><option value="buyer">買家</option><option value="seller">賣家</option><option value="admin">住宿組管理者</option></select></label><Button type="submit" icon={ArrowRight}>模擬登入</Button></form><small className="login-note">前端展示登入，不會驗證或保存密碼。登入後可從上方切換三種角色。</small></section><aside className="login-aside"><div className="login-art"><ShoppingBag size={46} /></div><h2>交易談妥，交接交給拾光接力。</h2><div className="login-steps"><span>商品瀏覽</span><ArrowRight size={15} /><span>住宿組暫存</span><ArrowRight size={15} /><span>買家取件</span></div></aside></main>;
}

function MessagesPage({ role, items, messages, initialItemId, onSend, onOpen }) {
  const conversations = items.filter(item => item.buyer || (messages[item.id] || []).length);
  const [selected, setSelected] = useState(initialItemId || conversations[0]?.id || '');
  const [draft, setDraft] = useState('');
  useEffect(() => { if (initialItemId && conversations.some(item => item.id === initialItemId)) setSelected(initialItemId); }, [initialItemId, items]);
  const current = conversations.find(item => item.id === selected) || conversations[0];
  const entries = current ? messages[current.id] || [] : [];
  return <div className="messages-layout"><section className="panel conversation-list"><div className="panel-head"><div><h3>案件對話</h3><p>{conversations.length} 筆案件</p></div><MessageCircle size={19} /></div>{conversations.map(item => <button key={item.id} className={`conversation-row ${current?.id === item.id ? 'active' : ''}`} onClick={() => setSelected(item.id)}><img src={item.img || fallbackPic} alt="" onError={handleImageError} /><span><b>{item.name}</b><small>{item.id} · {item.status}</small><small>{(messages[item.id] || []).length ? (messages[item.id] || []).at(-1).text : '開始案件溝通'}</small></span>{(messages[item.id] || []).length > 0 && <em>{messages[item.id].length}</em>}</button>)}{!conversations.length && <p className="notification-empty">預約商品或建立案件後，對話會顯示在這裡。</p>}</section>
    <section className="panel chat-panel">{current ? <><div className="chat-head"><div><b>{role === 'seller' ? current.buyer || '買家' : role === 'buyer' ? safeOwner(current) : `${safeOwner(current)} / ${current.buyer || '買家'}`}</b><small>{current.name} · {current.id}　<Tag tone={statusTone(current.status)}>{current.status}</Tag></small></div><Button kind="outline" onClick={() => onOpen(current.id)}>案件詳情</Button></div><div className="chat-messages">{entries.length ? entries.map(entry => <div key={entry.id} className={`chat-message ${entry.role === role ? 'mine' : ''}`}><small>{entry.sender}</small><p>{entry.text}</p><time>{entry.time}</time></div>) : <div className="chat-empty"><MessageCircle size={24} /><b>這是案件專屬對話</b><span>交件與取件安排可以在這裡討論。</span></div>}</div><form className="chat-compose" onSubmit={event => { event.preventDefault(); onSend(current.id, draft); setDraft(''); }}><input value={draft} onChange={event => setDraft(event.target.value)} placeholder="輸入案件訊息…" aria-label="輸入案件訊息" /><Button type="submit" disabled={!draft.trim()} icon={ArrowRight}>送出</Button></form></> : <div className="chat-empty"><MessageCircle size={28} /><b>尚無案件對話</b><span>預約商品後，買賣雙方即可在案件中溝通。</span></div>}</section></div>;
}

function Dashboard({ role, items, setPage, setModal, school, openOverdue, occupiedSlots }) {
  const overdueItems = items.filter(isOverdueActive);
  const visibleItems = role === 'seller'
    ? items.filter(item => !['已完成', '已取回物品', '已完成處理'].includes(item.status)).slice(0, 3)
    : role === 'buyer'
      ? items.slice(0, 3)
      : items.slice(0, 3);

  const cards = role === 'admin' ? [
    ['暫存使用量', `${occupiedSlots} / 10`, '格位使用或保留', 'space', Box, 'blue'],
    ['待確認交件', String(items.filter(item => item.status === '待入庫確認').length), '件待核對', 'cases', Package, 'violet'],
    ['等待取件', String(items.filter(item => item.status === '等待取件' || item.status === '買家已重新預約').length), '件已完成入庫', 'cases', ShoppingBag, 'green'],
    ['逾時案件', String(overdueItems.length), '件需要處理', 'overdue', Clock3, 'orange']
  ] : role === 'buyer' ? [
    ['待取件物品', String(items.filter(item => ['等待取件', '買家已重新預約'].includes(item.status)).length), '件已安排或待取件', 'cases', ShoppingBag, 'blue'],
    ['逾時案件', String(overdueItems.length), '件需要回覆', 'overdue', Clock3, 'orange'],
    ['已完成交接', String(items.filter(item => item.buyer === '張同學' && completedStatuses.includes(item.status)).length), '件已完成處理', 'cases', CheckCircle2, 'green']
  ] : [
    ['進行中交接', String(items.filter(item => !completedStatuses.includes(item.status)).length), '件物品正在接力', 'cases', ArrowDownUp, 'blue'],
    ['待確認預約', String(items.filter(item => item.status === '待入庫確認').length), '筆等待住宿組確認', 'cases', CalendarDays, 'violet'],
    ['逾時案件', String(overdueItems.length), '件需要留意', 'overdue', Clock3, 'orange']
  ];

  return <>
    <section className={`hero ${role}`}>
      <div className="hero-copy">
        <div className="hero-pill"><Sparkles size={14} /> 校園交接服務</div>
        <h2>{role === 'seller' ? <>先把物品交好，<br />安心迎接新的旅程。</> : role === 'buyer' ? <>你的下一件好物，<br />正在等你帶回宿舍。</> : <>空間、案件、進度，<br />一頁清楚掌握。</>}</h2>
        <p>{role === 'seller' ? '遇到交件與取件時間不同？交給校園暫存服務接力。' : role === 'buyer' ? '查看取件資訊，確認方便的時間，把好物帶回家。' : '掌握暫存使用狀況，讓每件物品都有清楚的交接紀錄。'}</p>
        {role === 'seller' ? <Button kind="white" icon={Plus} onClick={() => setPage('new')}>開始登記交件</Button>
          : role === 'buyer' ? <Button kind="white" icon={Clock3} onClick={() => setPage('overdue')}>查看逾時與取件安排</Button>
            : <Button kind="white" icon={ListFilter} onClick={() => setPage('cases')}>查看所有案件</Button>}
      </div>
      <div className="hero-art"><div className="orbit o1" /><div className="orbit o2" />
        <div className="hero-box"><img src={role === 'buyer' ? pics.books : role === 'admin' ? pics.chair : pics.lamp} alt="交接物品" onError={handleImageError} /><span><Check size={15} /> 交接有安排</span></div>
        <div className="float-card"><span className="float-check"><Check size={14} /></span><div><b>流程順利進行中</b><small>校園交接服務為你接力</small></div></div>
        <div className="spark s1">✳</div><div className="spark s2">✦</div>
      </div>
    </section>

    {role === 'buyer' && overdueItems.some(item => item.notifiedBuyer && item.status === '等待買家處理') && <button className="overdue-alert" onClick={() => openOverdue(overdueItems.find(item => item.notifiedBuyer && item.status === '等待買家處理').id)}>
      <Clock3 size={18} /><span><b>有逾時案件需要你選擇後續安排</b><small>可重新預約取件，或同意由住宿組安排捐贈／回收。</small></span><ChevronRight size={17} />
    </button>}
    {role === 'seller' && overdueItems.some(item => item.notifiedSeller) && <button className="overdue-alert seller-overdue-alert" onClick={() => openOverdue(overdueItems.find(item => item.notifiedSeller).id)}>
      <Bell size={18} /><span><b>住宿組通知：逾時案件需要留意</b><small>{overdueItems.find(item => item.notifiedSeller).name}・案件 {overdueItems.find(item => item.notifiedSeller).id}，可查看進度或申請取回。</small></span><ChevronRight size={17} />
    </button>}

    <div className="section-heading"><div><h2>{role === 'admin' ? '管理概況' : role === 'buyer' ? '取件一覽' : '本週交接概況'}</h2><p>即時掌握案件狀態與下一步</p></div><span className="today"><CalendarDays size={15} /> {formatWeekday(REPORT_DATE)}</span></div>
    <div className="stat-grid">{cards.map(([label, value, sub, target, Icon, color]) => <button key={label} className="stat-card" onClick={() => setPage(target)}>
      <div className={`stat-icon ${color}`}><Icon size={18} /></div><div className="stat-info"><span>{label}</span><strong>{value}</strong><small>{sub}</small></div><ChevronRight className="stat-arrow" size={16} />
    </button>)}</div>

    <div className="two-col">
      <section className="panel"><div className="panel-head"><div><h3>{role === 'buyer' ? '為你安排的取件' : role === 'admin' ? '近期待處理案件' : '近期交接案件'}</h3><p>{role === 'buyer' ? '查看取件期限與目前進度' : role === 'admin' ? '確認入庫、取件或逾時事項' : '每一筆案件都有清楚的下一步'}</p></div><button className="text-link" onClick={() => setPage('cases')}>查看全部 <ArrowRight size={15} /></button></div>
        <div className="product-list">{visibleItems.map(item => <Product key={item.id} item={item} compact onOpen={() => setModal(`detail:${item.id}`)} />)}</div>
      </section>
      <section className="panel timeline-panel"><div className="panel-head"><div><h3>{role === 'admin' ? '今日值班提醒' : '交接流程小抄'}</h3><p>{school?.name}・展示流程</p></div><div className="mini-illustration"><Box size={17} /></div></div>
        <div className="mini-timeline">{[['01', '賣家登記交件', '填妥商品及買家資料'], ['02', '住宿組確認入庫', '核對物品與暫存位置'], ['03', '買家確認取件', '依安排取件並完成交接']].map(([number, title, description], index) => <div className="mini-step" key={number}><span className={index === 0 ? 'done' : ''}>{index === 0 ? <Check size={13} /> : number}</span><div><b>{title}</b><small>{description}</small></div>{index < 2 && <div className="step-line" />}</div>)}</div>
        {role === 'admin' && overdueItems.length > 0 && <button className="reminder" onClick={() => openOverdue(overdueItems[0].id)}><Clock3 size={16} /><span><b>有 {overdueItems.length} 件逾時案件需要處理</b><small>通知雙方並記錄買家與賣家的後續選擇</small></span><ChevronRight size={16} /></button>}
      </section>
    </div>
    <section className="process-strip"><div><div className="process-icon"><ShieldCheck size={21} /></div><span><b>交易由你們談妥，交接由我們接力</b><small>拾光補上交件、暫存與取件流程，不取代既有交易平台。</small></span></div><button onClick={() => setModal('guide')}>了解服務流程 <ArrowRight size={15} /></button></section>
  </>;
}

function NewForm({ onCancel, onSubmit, availableSlots, timeSlots }) {
  const openSlots = timeSlots.filter(slot => slot.open);
  const [value, setValue] = useState(() => ({ name: '', category: '生活用品', price: '', buyer: '', contact: '', date: REPORT_DATE, slot: (timeSlots.find(slot => slot.open) || timeSlots[0])?.time || '' }));
  const large = value.category === '大型家具';
  const set = (key, next) => setValue(current => ({ ...current, [key]: next }));
  return <div className="form-layout"><section className="panel form-panel">
    <div className="form-intro"><div className="stat-icon blue"><Package size={19} /></div><div><h3>交件資料</h3><p>填寫交易談妥後的物品與聯絡資訊</p></div></div>
    {large && <div className="alert warning"><CircleHelp size={17} /><span><b>大型家具不適用暫存交接</b><small>請由買賣雙方自行安排時間與搬運方式。</small></span></div>}
    <form onSubmit={event => { event.preventDefault(); if (!large && value.date >= REPORT_DATE && openSlots.some(slot => slot.time === value.slot)) onSubmit({ ...value, price: Number(value.price || 0) }); }}>
      <label>商品名稱 <em>*</em><input required placeholder="例如：復古金屬檯燈" value={value.name} onChange={event => set('name', event.target.value)} /></label>
      <div className="form-row">
        <label>商品類型 <em>*</em><select value={value.category} onChange={event => set('category', event.target.value)}><option>生活用品</option><option>書籍</option><option>3C 配件</option><option>小型家具</option><option>大型家具</option></select></label>
        <label>交易金額 <span className="optional">選填</span><div className="input-prefix"><span>NT$</span><input type="number" min="0" placeholder="0" value={value.price} onChange={event => set('price', event.target.value)} /></div></label>
      </div>
      <label>買家姓名或稱呼 <em>*</em><input required placeholder="例如：張同學" value={value.buyer} onChange={event => set('buyer', event.target.value)} /></label>
      <label>買家聯絡方式 <em>*</em><input required placeholder="校園信箱或電話" value={value.contact} onChange={event => set('contact', event.target.value)} /><small className="help">僅供本次交接聯繫，畫面以模擬資料展示。</small></label>
      <div className="form-divider" />
      <div className="form-intro"><div className="stat-icon violet"><CalendarDays size={19} /></div><div><h3>預約交件時段</h3><p>以下為展示用時段與暫存狀況</p></div></div>
      <div className="form-row"><label>預計交件日期<input type="date" min={REPORT_DATE} required value={value.date} onChange={event => set('date', event.target.value)} /></label><label>開放時段<select value={openSlots.some(slot => slot.time === value.slot) ? value.slot : openSlots[0]?.time || ''} onChange={event => set('slot', event.target.value)} disabled={!openSlots.length}>{openSlots.length ? openSlots.map(slot => <option key={slot.time}>{slot.time}</option>) : <option value="">目前沒有開放時段</option>}</select></label></div>
      {!openSlots.length && <div className="alert warning"><Clock3 size={17} /><span><b>目前沒有開放交件時段</b><small>請等待住宿組重新開放時段後再登記。</small></span></div>}
      <div className={`capacity ${availableSlots === 0 ? 'capacity-full' : ''}`}><div className="capacity-icon"><Box size={17} /></div><span><b>{availableSlots === 0 ? '展示暫存空間目前額滿' : `展示暫存狀況：尚有 ${availableSlots} 個位置`}</b><small>{availableSlots === 0 ? '目前先暫停預約，待有空位釋出後再安排。' : '實際空位與時段以管理端設定為準'}</small></span><Tag tone={availableSlots === 0 ? 'red' : 'green'}>{availableSlots === 0 ? '暫停預約' : '可預約'}</Tag></div>
      <div className="form-actions"><Button kind="ghost" onClick={onCancel}>取消</Button><Button type="submit" icon={ArrowRight} disabled={large || availableSlots === 0 || !openSlots.length}>送出交件預約</Button></div>
    </form>
  </section><aside className="form-aside"><div className="side-preview"><span className="eyebrow">HANDOFF CHECKLIST</span><h3>送出前確認</h3>{['交易已由雙方談妥', '買家聯絡資訊正確', '物品可由一人搬運', '可於預約時段交件'].map((text, index) => <div key={text}><span>{index + 1}</span>{text}</div>)}<div className="notice-box"><ShieldCheck size={18} /><p>交件後由住宿組確認物品入庫，完成後再通知買家取件。</p></div></div><img className="aside-image" src={pics.lamp} alt="校園物品交接" onError={handleImageError} /><div className="image-caption"><Sparkles size={14} /> 讓好物，繼續陪伴下一段生活</div></aside></div>;
}

function CasesPage({ role, items, query, setQuery, update, onNotifyBuyer, setModal, setPage }) {
  const [filter, setFilter] = useState('全部案件');
  const [filterOpen, setFilterOpen] = useState(false);
  const filters = ['全部案件', '待入庫確認', '暫存中', '等待取件', '逾時處理', '已完成'];
  const filtered = items.filter(item => {
    if (filter === '全部案件') return true;
    if (filter === '逾時處理') return isOverdueActive(item);
    if (filter === '已完成') return completedStatuses.includes(item.status);
    return item.status === filter;
  });
  return <>
    <div className="case-toolbar"><label className="search"><Search size={17} /><input placeholder="搜尋商品、案件編號或姓名" value={query} onChange={event => setQuery(event.target.value)} /><kbd>搜尋</kbd></label>
      <div className="filter-wrap"><button className="filter-button" onClick={() => setFilterOpen(value => !value)} aria-expanded={filterOpen}><ListFilter size={16} /> 篩選 <ChevronDown size={14} /></button>
        {filterOpen && <div className="filter-menu">{filters.map(option => <button key={option} className={filter === option ? 'active' : ''} onClick={() => { setFilter(option); setFilterOpen(false); }}>{option}</button>)}</div>}
      </div><span className="count-text">共 {filtered.length} 筆展示案件</span>
    </div>
    <div className="filter-tabs">{filters.map(option => <button key={option} className={filter === option ? 'on' : ''} onClick={() => setFilter(option)}>{option}{option === '逾時處理' && <span className="tab-count">{items.filter(isOverdueActive).length}</span>}</button>)}</div>
    <div className="case-table"><div className="table-head"><span>物品與案件編號</span><span>買賣雙方</span><span>交接安排</span><span>目前狀態</span><span>操作</span></div>
      {filtered.map(item => <div className="table-row" key={item.id}>
        <button className="table-product" onClick={() => setModal(`detail:${item.id}`)}><img src={item.img || fallbackPic} alt={item.name} onError={handleImageError} /><span><b>{item.name}</b><small>{item.id}　·　NT$ {item.price}</small></span></button>
        <div className="party"><b>{role === 'buyer' ? '周以安（賣家）' : role === 'seller' ? item.buyer : `周以安 → ${item.buyer}`}</b><small>校園交接預約</small></div>
        <div className="arrange"><b><CalendarDays size={14} />{item.newPickupDate ? formatDate(item.newPickupDate) : formatDate(item.date)}</b><small><Clock3 size={13} />{item.newPickupSlot || item.slot} {item.place !== '待住宿組安排' && `· ${item.place}`}</small>{item.reservationDate && <small>預約日期：{formatDate(item.reservationDate)}</small>}</div>
        <div><Tag tone={statusTone(item.status)}>{item.status}</Tag></div>
        <div className="row-actions"><button className="view-button" onClick={() => setModal(`detail:${item.id}`)}>詳情 <ChevronRight size={14} /></button>
          {role === 'admin' && item.status === '待入庫確認' && <button className="small-action" onClick={() => update(item.id, { status: '暫存中', place: 'A 區・05 格' }, '住宿組已確認物品入庫。')}>確認入庫</button>}
          {role === 'admin' && item.status === '暫存中' && <button className="view-button" onClick={() => onNotifyBuyer(item.id)}>通知買家 <ChevronRight size={14} /></button>}
          {role === 'buyer' && item.status === '等待取件' && <button className="small-action green-action" onClick={() => update(item.id, { status: '已完成', place: '已完成取件' }, '買家已確認完成取件。')}>確認取件</button>}
          {role === 'admin' && isOverdueActive(item) && <button className="small-action orange-action" onClick={() => setPage('overdue')}>處理案件</button>}
          {role === 'buyer' && isOverdueActive(item) && <button className="small-action orange-action" onClick={() => setPage('overdue')}>選擇處理方式</button>}
          {role === 'admin' && item.isTestData && item.id === 'DH-2409' && <button className="view-button danger-link" onClick={() => setModal(`delete-test:${item.id}`)}><Trash2 size={13} />刪除測試案件</button>}
        </div>
      </div>)}
    </div>
    {filtered.length === 0 && <div className="empty-state"><Package size={30} /><b>目前沒有符合條件的案件</b><span>試試其他狀態或搜尋關鍵字</span></div>}
  </>;
}

function OverduePage({ role, items, onNotify, onNotifyRecipient, onRequestSellerReturn, onReschedule, onRetrieve, onConsent, onConfirmReturn, onFinalize, onStartFinalProcessing, onCompletePickup, onOpenDetail, onReset }) {
  const active = items.filter(isOverdueActive);
  const resolved = items.filter(item => item.overdueCase && completedStatuses.includes(item.status));
  return <div className="overdue-page">
    <section className="overdue-intro"><div className="overdue-intro-icon"><Clock3 size={21} /></div><div><h2>{role === 'buyer' ? '逾時案件通知' : role === 'seller' ? '逾時案件與取回申請' : '逾時案件處理清單'}</h2><p>{role === 'buyer' ? '重新預約取件，或同意由住宿組安排物品後續處理。' : role === 'seller' ? '查看住宿組通知、買家處理進度，或申請取回物品。' : '通知雙方，依買家與賣家的處理選擇協調結案。'}</p></div>
      {role === 'admin' && items.some(item => item.id === 'DH-2405') && <Button kind="outline" onClick={onReset}>重設展示案例</Button>}
    </section>
    {!active.length && !resolved.length && <div className="empty-state"><CheckCircle2 size={30} /><b>目前沒有待處理的逾時案件</b><span>可從案件列表查看其他案件。</span></div>}
    {active.map(item => role === 'buyer'
      ? <BuyerOverdueCard key={item.id} item={item} onReschedule={onReschedule} onConsent={onConsent} onCompletePickup={onCompletePickup} onOpenDetail={onOpenDetail} />
      : role === 'admin'
        ? <AdminOverdueCard key={item.id} item={item} onNotify={onNotify} onNotifyRecipient={onNotifyRecipient} onConfirmReturn={onConfirmReturn} onFinalize={onFinalize} onStartFinalProcessing={onStartFinalProcessing} onOpenDetail={onOpenDetail} />
        : <SellerOverdueCard key={item.id} item={item} onRequestReturn={onRequestSellerReturn} onOpenDetail={onOpenDetail} />
    )}
    {resolved.length > 0 && <section className="panel resolved-panel"><div className="panel-head"><div><h3>已完成的逾時案件</h3><p>保留處理方式及案件歷程。</p></div></div>
      {resolved.map(item => <div className="resolved-row" key={item.id}><div><b>{item.name}</b><small>{item.id} · {item.buyer}</small></div><Tag tone="green">{item.status}</Tag><span>{item.handlingMethod ? `處理方式：${item.handlingMethod}` : item.returnRequestedBy === 'seller' ? '物品已由賣家取回' : '買家已完成取件'}</span><button className="view-button" onClick={() => onOpenDetail(item.id)}>查看紀錄 <ChevronRight size={14} /></button></div>)}
    </section>}
    <div className="prototype-note"><CircleHelp size={16} /> 通知只顯示於拾光系統內，不會發送 Email 或簡訊。</div>
  </div>;
}

function BuyerOverdueCard({ item, onReschedule, onConsent, onCompletePickup, onOpenDetail }) {
  return <section className="panel overdue-card buyer-overdue-card">
    <div className="overdue-card-head"><div className="overdue-product"><img src={item.img || fallbackPic} alt={item.name} onError={handleImageError} /><div><span className="eyebrow">OVERDUE CASE · {item.id}</span><h3>{item.name}</h3><p>賣家：{DEMO_SELLER}　·　原取件安排：{formatDate(item.date)} {item.slot}</p></div></div><Tag tone={statusTone(item.status)}>{item.status}</Tag></div>
    <div className="overdue-summary"><div><span>原暫存位置</span><b>{item.place}</b></div><div><span>住宿組通知</span><b>{item.notifiedBuyer ? '已通知買家' : '尚未通知買家'}</b></div><div><span>目前選擇</span><b>{item.buyerDecision || '尚未選擇'}</b></div></div>
    {item.status === '待通知雙方' && <div className="decision-wait"><Clock3 size={17} /><span><b>等待住宿組通知</b><small>收到住宿組系統通知後，才能選擇後續方式。</small></span></div>}
    {item.status === '等待買家處理' && item.notifiedBuyer && <div className="buyer-decision-area"><div><b>請選擇後續處理方式</b><p>你可以重新預約取件，或同意不再取回物品，由住宿組安排捐贈或回收。</p></div><div className="overdue-actions"><Button icon={CalendarDays} onClick={() => onReschedule(item.id)}>重新預約取件</Button><Button kind="ghost" icon={HandHeart} onClick={() => onConsent(item.id)}>同意不再取回</Button></div></div>}
    {item.status === '買家已重新預約' && <div className="decision-wait success"><CalendarDays size={17} /><span><b>已重新預約：{formatDate(item.newPickupDate)}・{item.newPickupSlot}</b><small>依新安排完成取件後，請確認取件完成。</small></span><Button icon={Check} onClick={() => onCompletePickup(item.id)}>確認已完成取件</Button></div>}
    {item.status === '待住宿組確認取回' && <div className="decision-wait"><Package size={17} /><span><b>賣家已申請取回，待住宿組確認</b><small>住宿組會在實際取回後更新案件。</small></span></div>}
    {['買家同意捐贈／回收', '待最終處理'].includes(item.status) && <div className="decision-wait success"><HandHeart size={17} /><span><b>已同意不再取回物品</b><small>住宿組將安排捐贈或回收並留下處理紀錄。</small></span></div>}
    {completedStatuses.includes(item.status) && <div className="decision-wait success"><CheckCircle2 size={17} /><span><b>案件已完成</b><small>{item.handlingMethod ? `已完成${item.handlingMethod}。` : item.returnRequestedBy === 'seller' ? '賣家已取回物品。' : '已完成取件。'}</small></span></div>}
    <div className="overdue-card-footer"><button className="view-button" onClick={() => onOpenDetail(item.id)}>查看案件紀錄 <ChevronRight size={14} /></button></div>
  </section>;
}

function SellerOverdueCard({ item, onRequestReturn, onOpenDetail }) {
  return <section className="panel overdue-card seller-overdue-card">
    <div className="overdue-card-head"><div className="overdue-product"><img src={item.img || fallbackPic} alt={item.name} onError={handleImageError} /><div><span className="eyebrow">OVERDUE CASE · {item.id}</span><h3>{item.name}</h3><p>案件編號 {item.id}　·　原預約時段：{formatDate(item.date)} {item.slot}</p></div></div><Tag tone={statusTone(item.status)}>{item.status}</Tag></div>
    <div className="overdue-summary"><div><span>逾時原因</span><b>{item.overdueReason || '超過原取件期限，尚未完成取件。'}</b></div><div><span>住宿組通知賣家</span><b>{item.notifiedSeller ? '已通知' : '尚未通知'}</b></div><div><span>買家目前進度</span><b>{item.buyerDecision || item.overdueStep || '等待買家處理'}</b></div></div>
    {item.status === '等待買家處理' && item.notifiedSeller && !item.buyerDecision && <div className="buyer-decision-area"><div><b>你可以申請取回物品</b><p>送出後由住宿組確認實際取回；買家尚未選擇處理方式。</p></div><Button icon={Package} onClick={() => onRequestReturn(item.id)}>我要取回物品</Button></div>}
    {item.status === '待住宿組確認取回' && item.returnRequestedBy === 'seller' && <div className="decision-wait"><Package size={17} /><span><b>賣家已申請取回，待住宿組確認</b><small>住宿組確認實際取回後會更新案件狀態。</small></span></div>}
    {item.status === '買家已重新預約' && <div className="decision-wait"><CalendarDays size={17} /><span><b>買家已重新預約</b><small>{formatDate(item.newPickupDate)}・{item.newPickupSlot}，等待買家完成取件。</small></span></div>}
    {['買家同意捐贈／回收', '待最終處理'].includes(item.status) && <div className="decision-wait"><HandHeart size={17} /><span><b>買家同意不再取回</b><small>住宿組將記錄捐贈或回收結果。</small></span></div>}
    {completedStatuses.includes(item.status) && <div className="decision-wait success"><CheckCircle2 size={17} /><span><b>案件已完成</b><small>{item.returnRequestedBy === 'seller' ? '賣家已取回物品。' : item.handlingMethod ? `已完成${item.handlingMethod}。` : '買家已完成取件。'}</small></span></div>}
    <div className="overdue-card-footer"><div className="history-preview">{(item.history || []).slice(-2).map((entry, index) => <small key={`${entry.time}-${index}`}>{entry.time}　{entry.text}</small>)}</div><button className="view-button" onClick={() => onOpenDetail(item.id)}>查看案件紀錄 <ChevronRight size={14} /></button></div>
  </section>;
}

function AdminOverdueCard({ item, onNotify, onNotifyRecipient, onConfirmReturn, onFinalize, onStartFinalProcessing, onOpenDetail }) {
  const [method, setMethod] = useState('捐贈');
  const [record, setRecord] = useState('已取得買家同意，依選定方式完成物品處理。');
  return <section className="panel overdue-card admin-overdue-card">
    <div className="overdue-card-head"><div className="overdue-product"><img src={item.img || fallbackPic} alt={item.name} onError={handleImageError} /><div><span className="eyebrow">OVERDUE CASE · {item.id}</span><h3>{item.name}</h3><p>賣家：{DEMO_SELLER}　·　買家：{item.buyer}　·　原取件：{formatDate(item.date)} {item.slot}</p></div></div><Tag tone={statusTone(item.status)}>{item.status}</Tag></div>
    <div className="overdue-summary"><div><span>買家通知</span><b>{item.notifiedBuyer ? '已通知' : '待通知'}</b></div><div><span>賣家通知</span><b>{item.notifiedSeller ? '已通知' : '待通知'}</b></div><div><span>買家安排</span><b>{item.newPickupDate ? `${formatDate(item.newPickupDate)}・${item.newPickupSlot}` : item.buyerDecision || '尚未選擇'}</b></div><div><span>賣家取回申請</span><b>{item.returnRequestedBy === 'seller' ? '已提出' : '尚未提出'}</b></div></div>
    <div className="admin-progress"><span>目前處理進度</span><b>{item.overdueStep || item.status}</b></div>
    {item.status === '待通知雙方' && <div className="admin-action-area"><div><b>通知買家及賣家</b><p>建立雙方各自的拾光系統內通知。</p></div><Button icon={Bell} onClick={() => onNotify(item.id)}>通知買家及賣家</Button></div>}
    {item.status === '等待買家處理' && <div className="notification-actions">
      {!item.buyerDecision && <Button kind="outline" icon={Bell} onClick={() => onNotifyRecipient(item.id, ['buyer'])}>{item.notifiedBuyer ? '重新通知買家' : '通知買家'}</Button>}
      {!item.returnRequestedBy && <Button kind="outline" icon={Bell} onClick={() => onNotifyRecipient(item.id, ['seller'])}>{item.notifiedSeller ? '重新通知賣家' : '通知賣家'}</Button>}
    </div>}
    {item.status === '等待買家處理' && <div className="decision-wait"><Clock3 size={17} /><span><b>等待買家處理</b><small>買家可重新預約，或同意不再取回；賣家可提出取回申請。</small></span></div>}
    {item.status === '買家已重新預約' && <div className="decision-wait success"><CalendarDays size={17} /><span><b>買家已重新預約取件</b><small>新時段：{formatDate(item.newPickupDate)}・{item.newPickupSlot}。等待買家完成取件。</small></span></div>}
    {item.status === '待住宿組確認取回' && item.returnRequestedBy === 'seller' && <div className="admin-action-area"><div><b>賣家已申請取回物品</b><p>請先確認賣家已實際取回，再完成案件。</p></div><Button icon={Check} onClick={() => onConfirmReturn(item.id)}>確認賣家已取回</Button></div>}
    {item.status === '買家同意捐贈／回收' && <div className="admin-action-area"><div><b>買家已同意不再取回</b><p>可進入最終處理步驟，選擇捐贈或回收並記錄結果。</p></div><Button icon={Check} onClick={() => onStartFinalProcessing(item.id)}>開始最終處理</Button></div>}
    {item.status === '待最終處理' && item.buyerDecision === '買家同意捐贈／回收' && <form className="disposal-form" onSubmit={event => { event.preventDefault(); onFinalize(item.id, method, record); }}>
      <div><b>待最終處理</b><p>買家已明確同意不再取回，請選擇捐贈或回收並留下處理紀錄。</p></div>
      <div className="form-row"><label>處理方式<select value={method} onChange={event => setMethod(event.target.value)}><option value="捐贈">捐贈</option><option value="回收">回收</option></select></label><label>處理紀錄<textarea required value={record} onChange={event => setRecord(event.target.value)} /></label></div>
      <div className="form-actions"><Button type="submit" icon={Check}>確認完成處理</Button></div>
    </form>}
    {completedStatuses.includes(item.status) && <div className="decision-wait success"><CheckCircle2 size={17} /><span><b>案件已完成</b><small>{item.handlingMethod ? `處理方式：${item.handlingMethod}。${item.processingRecord || ''}` : item.returnRequestedBy === 'seller' ? '賣家已取回物品。' : '物品已完成取件。'}</small></span></div>}
    <div className="overdue-card-footer"><div className="history-preview">{(item.history || []).slice(-2).map((entry, index) => <small key={`${entry.time}-${index}`}>{entry.time}　{entry.text}</small>)}</div><button className="view-button" onClick={() => onOpenDetail(item.id)}>查看完整紀錄 <ChevronRight size={14} /></button></div>
  </section>;
}

function SpacePage({ items, onUpdate, onOpen, onNotice, timeSlots, onToggleTimeSlot, occupiedSlots, availableSlots }) {
  const [slotChoice, setSlotChoice] = useState({});
  const managed = items.filter(item => !completedStatuses.includes(item.status) && item.status !== '上架中');
  const slotItem = (number) => items.find(item => !completedStatuses.includes(item.status) && item.place?.includes(`・${String(number).padStart(2, '0')} 格`));
  const checkin = item => {
    const assigned = Number(item.place?.match(/・(\d{2}) 格/)?.[1]);
    const assignedToThisItem = assigned && slotItem(assigned)?.id === item.id;
    const number = Number(slotChoice[item.id] || (assignedToThisItem ? assigned : '') || Array.from({ length: 10 }, (_, i) => i + 1).find(i => !slotItem(i)));
    if (!Number.isInteger(number) || number < 1 || number > 10 || (slotItem(number) && slotItem(number).id !== item.id)) return;
    onUpdate(item.id, { status: '暫存中', place: `A 區・${String(number).padStart(2, '0')} 格` }, `住宿組已確認入庫，分配至 A${String(number).padStart(2, '0')} 格。`);
  };
  return <><div className="space-summary"><section className="panel capacity-panel"><div className="panel-head"><div><h3>暫存格位 A01–A10</h3><p>格位由案件狀態與案件位置即時計算</p></div><div className="stat-icon blue"><Box size={19} /></div></div>
    <div className="capacity-numbers"><strong>{occupiedSlots}<span> / 10</span></strong><span>格位使用或保留</span><Tag tone={availableSlots ? 'green' : 'red'}>尚有 {availableSlots} 格</Tag></div><div className="progress"><span style={{ width: `${(occupiedSlots / 10) * 100}%` }} /></div><div className="progress-label"><span>使用或保留 {occupiedSlots} 格</span><span>展示容量 10 格</span></div>
    <div className="live-slot-grid">{Array.from({ length: 10 }, (_, index) => { const number = index + 1; const item = slotItem(number); const overdue = item && isOverdueActive(item); return <button key={number} className={`live-slot ${item ? overdue ? 'overdue-slot' : item.status === '待入庫確認' ? 'reserved-slot' : item.status === '等待取件' ? 'pickup-slot' : 'occupied-slot' : 'vacant-slot'}`} onClick={() => item ? onOpen(item.id) : onNotice(`A${String(number).padStart(2, '0')} 目前空位。`)}><b>A{String(number).padStart(2, '0')}</b><small>{item ? overdue ? '逾時保留' : item.status === '待入庫確認' ? '預約保留' : item.status === '等待取件' ? '待取件' : '使用中' : '空位'}</small>{item && <span>{item.name}</span>}</button>})}</div><div className="legend"><span><i className="occupied" />使用中</span><span><i className="pickup" />待取件</span><span><i className="overdue" />逾時保留</span><span><i />空位</span></div>
  </section><section className="panel hours-panel"><div className="panel-head"><div><h3>今日開放時段</h3><p>{formatWeekday(REPORT_DATE)}</p></div><Button kind="outline" icon={Settings2} onClick={() => onNotice('時段設定為展示操作；此項不會連接正式預約資料。')}>編輯時段</Button></div>
    {timeSlots.map((slot, index) => <div className="hour-row" key={slot.time}><div className="hour-icon"><Clock3 size={16} /></div><span><b>{slot.time}</b><small>{slot.used} 件預約 / 展示時段</small></span><label className="switch"><input type="checkbox" checked={slot.open} onChange={() => onToggleTimeSlot(index)} /><span /></label></div>)}
    <div className="hours-tip"><CircleHelp size={15} /> 每日開放安排為介面展示內容，可依實際規劃調整。</div></section></div>
    <section className="panel intake-panel"><div className="panel-head"><div><h3>待確認入庫</h3><p>選擇空格後完成入庫，案件位置會同步更新</p></div></div>{managed.filter(item => item.status === '待入庫確認').map(item => { const currentSlot = Number(item.place?.match(/・(\d{2}) 格/)?.[1]); const existingSlotAvailable = currentSlot && slotItem(currentSlot)?.id === item.id; const choices = Array.from({ length: 10 }, (_, i) => i + 1).filter(number => !slotItem(number) || slotItem(number)?.id === item.id); return <div className="intake-row" key={item.id}><span><b>{item.name}</b><small>{item.id} · 買家 {item.buyer || '待確認'} · 取件 {formatDate(item.date)} {item.slot}</small>{item.reservationDate && <small>預約日期：{formatDate(item.reservationDate)} · 期限：{formatDate(item.pickupDeadline)}</small>}</span><select value={slotChoice[item.id] || (existingSlotAvailable ? currentSlot : '')} onChange={event => setSlotChoice(current => ({ ...current, [item.id]: event.target.value }))}><option value="">選擇空格</option>{choices.map(number => <option key={number} value={number}>A{String(number).padStart(2, '0')}</option>)}</select><Button disabled={!choices.length} onClick={() => checkin(item)}>確認入庫</Button></div>})}{!managed.some(item => item.status === '待入庫確認') && <p className="notification-empty">目前沒有待確認入庫案件。</p>}</section>
    <section className="panel"><div className="panel-head"><div><h3>暫存管理提醒</h3><p>逾時案件仍保留格位，完成處理後才會釋出</p></div></div><div className="space-reminders"><div><div className="reminder-dot blue-dot" /><span><b>完成取件後釋出格位</b><small>案件狀態更新為完成後，格位會自動顯示空位。</small></span></div><div><div className="reminder-dot amber-dot" /><span><b>逾時案件保留原位置</b><small>住宿組完成賣家取回、捐贈或回收後才會釋出。</small></span></div><div><div className="reminder-dot violet-dot" /><span><b>大型家具分流處理</b><small>登記時顯示分流提示，由買賣雙方自行安排搬運。</small></span></div></div></section></>;
}

function Modal({ name, close, items, role, update, setPage, timeSlots, onReschedule, onRetrieve, onConsent, onCompletePickup, onReset, onNotifyRecipients, onNotifyBuyer, onConfirmSellerReturn, onFinalize, onDeleteTest, onOpenDeleteTest, onOpenReschedule, onOpenConsent, onStartFinalProcessing, onReserve }) {
  const detail = name.startsWith('detail:');
  const item = detail ? items.find(value => value.id === name.split(':')[1]) : null;
  const [date, setDate] = useState(REPORT_NEXT_DAY);
  const [slot, setSlot] = useState(() => timeSlots.find(value => value.open)?.time || '10:00–12:00');
  const [method, setMethod] = useState('捐贈');
  const [record, setRecord] = useState('已取得買家同意，依選定方式完成處理。');
  if (detail && !item) return null;

  const dismiss = () => { if (name === 'onboarding') localStorage.setItem('shiguang-demo-guide-done', 'yes'); close(); };
  return <div className="modal-backdrop" onClick={dismiss}><div className={`modal ${detail ? 'detail-modal' : ''}`} onClick={event => event.stopPropagation()}>
    <button className="modal-x" onClick={dismiss} aria-label="關閉"><X size={18} /></button>
    {name === 'reset-overdue' ? <><div className="modal-icon"><CircleHelp size={22} /></div><h2>重設 DH-2405 展示案件？</h2><p className="modal-lede">只會將這筆逾時案例恢復為初始狀態，其他案件與資料不會變更。</p><div className="contact-card"><b>桌上循環扇・DH-2405</b><span>將清除本案的展示操作歷程，重設為「待通知雙方」。</span><span>此動作不會刪除其他案件。</span></div><div className="modal-actions"><Button kind="ghost" onClick={close}>取消</Button><Button icon={Check} onClick={() => { onReset(); close(); }}>重設此案例</Button></div>
    </> : name.startsWith('delete-test:') ? <><div className="modal-icon"><Trash2 size={22} /></div><h2>刪除展示測試案件 DH-2409？</h2><p className="modal-lede">只會刪除明確標記的 DH-2409 測試案件。DH-2405 與其他案件不會變更。</p><div className="contact-card"><b>{items.find(value => value.id === name.split(':')[1])?.name || '展示測試案件'}</b><span>案件資料、通知與操作紀錄會從目前瀏覽器的 localStorage 移除。</span><span>相關展示預約格位會同步釋出。</span></div><div className="modal-actions"><Button kind="ghost" onClick={close}>取消</Button><Button icon={Trash2} onClick={() => onDeleteTest(name.split(':')[1])}>確認刪除測試案件</Button></div>
    </> : name === 'guide' || name === 'onboarding' ? <><div className="modal-icon"><ShieldCheck size={22} /></div><h2>{name === 'onboarding' ? '歡迎使用拾光宿舍交接平台' : '讓交接，一步一步完成'}</h2><p className="modal-lede">先在商品瀏覽或案件中查看物品，再由賣家交件、住宿組確認入庫與暫存，最後由買家安排取件。</p>
      <div className="guide-list">{[['1', '商品瀏覽與溝通', '查看商品資訊，透過案件訊息確認交接細節'], ['2', '賣家登記交件', '填寫商品、買家聯絡方式與交件時段'], ['3', '住宿組確認入庫', '核對物品並分配 A01–A10 暫存格'], ['4', '買家安排取件', '查看暫存位置與取件資訊，完成後確認取件'], ['5', '逾時案件處理', '住宿組通知雙方，依後續安排完成處理']].map(([number, title, description]) => <div key={number}><span>{number}</span><section><b>{title}</b><small>{description}</small></section></div>)}</div><div className="modal-actions">{name === 'onboarding' && <Button kind="ghost" onClick={() => { localStorage.setItem('shiguang-demo-guide-done', 'yes'); close(); }}>跳過導覽</Button>}<Button onClick={() => { if (name === 'onboarding') localStorage.setItem('shiguang-demo-guide-done', 'yes'); close(); }}>開始使用</Button></div>
    </> : detail ? <>
      <div className="detail-hero"><img src={item.img || fallbackPic} alt={item.name} onError={handleImageError} /><div><Tag tone={statusTone(item.status)}>{item.status}</Tag><h2>{item.name}</h2><p>{item.category}　·　案件 {item.id}</p><strong>NT$ {item.price}</strong></div></div>
      <div className="detail-sections"><section><h3>交易資訊</h3><div className="detail-grid"><span>買家</span><b>{role === 'buyer' && item.buyer !== DEMO_BUYER ? (item.buyer ? '預約後由案件提供' : '尚未預約') : item.buyer || '尚未預約'}</b><span>賣家</span><b>{safeOwner(item)}</b><span>聯絡方式</span><b>{role === 'buyer' && item.buyer !== DEMO_BUYER ? '預約後於案件訊息聯絡' : item.contact}</b><span>交接方式</span><b>{item.place === '面交或住宿組暫存' ? '雙方協調面交或申請住宿組暫存' : '住宿組確認入庫後於指定格位取件'}</b>{item.reservationDate && <><span>預約日期</span><b>{formatDate(item.reservationDate)}</b></>}{item.pickupDeadline && <><span>取件期限</span><b>{formatDate(item.pickupDeadline)}</b></>}</div></section>
        <section><h3>交接安排</h3><div className="detail-grid"><span>原取件安排</span><b>{formatDate(item.date)}・{item.slot}</b><span>暫存位置</span><b>{item.place}</b><span>補約取件</span><b>{item.newPickupDate ? `${formatDate(item.newPickupDate)}・${item.newPickupSlot}` : '尚未補約'}</b></div></section>
        {item.overdueCase && <section className="overdue-detail-section"><h3>逾時處理狀態</h3><div className="detail-grid"><span>逾時原因</span><b>{item.overdueReason || '超過原取件期限，尚未完成取件。'}</b><span>買家通知</span><b>{notificationStatus(item, 'buyer')}</b><span>賣家通知</span><b>{notificationStatus(item, 'seller')}</b><span>買家重新預約</span><b>{item.newPickupDate ? `${formatDate(item.newPickupDate)}・${item.newPickupSlot}` : '尚未重新預約'}</b><span>賣家取回申請</span><b>{item.returnRequestedBy === 'seller' ? '已提出，待住宿組確認' : '尚未提出'}</b><span>目前處理進度</span><b>{item.overdueStep || item.status}</b></div>
          {role === 'admin' && <div className="detail-overdue-actions">
            {item.status === '待通知雙方' && <Button icon={Bell} onClick={() => onNotifyRecipients(item.id, ['buyer', 'seller'])}>通知買家及賣家</Button>}
            {item.status === '等待買家處理' && !item.buyerDecision && <Button kind="outline" icon={Bell} onClick={() => onNotifyRecipients(item.id, ['buyer'])}>重新通知買家</Button>}
            {item.status === '等待買家處理' && !item.returnRequestedBy && <Button kind="outline" icon={Bell} onClick={() => onNotifyRecipients(item.id, ['seller'])}>重新通知賣家</Button>}
            {item.status === '待住宿組確認取回' && item.returnRequestedBy === 'seller' && <Button icon={Check} onClick={() => onConfirmSellerReturn(item.id)}>確認賣家已取回</Button>}
            {item.status === '買家同意捐贈／回收' && <Button icon={Check} onClick={() => onStartFinalProcessing(item.id)}>開始最終處理</Button>}
            {item.status === '待最終處理' && item.buyerDecision === '買家同意捐贈／回收' && <form className="disposal-form" onSubmit={event => { event.preventDefault(); onFinalize(item.id, method, record); }}><b>買家已同意不再取回；記錄最終處理</b><div className="form-row"><label>處理方式<select value={method} onChange={event => setMethod(event.target.value)}><option>捐贈</option><option>回收</option></select></label><label>處理紀錄<textarea required value={record} onChange={event => setRecord(event.target.value)} /></label></div><Button type="submit" icon={Check}>完成結案</Button></form>}
          </div>}
          {role === 'seller' && item.status === '等待買家處理' && item.notifiedSeller && !item.buyerDecision && <div className="detail-overdue-actions"><Button icon={Package} onClick={() => { close(); onRetrieve(item.id); }}>我要取回物品</Button></div>}
          {role === 'buyer' && item.buyer === DEMO_BUYER && item.status === '等待買家處理' && item.notifiedBuyer && <div className="detail-overdue-actions"><Button icon={CalendarDays} onClick={() => { close(); onOpenReschedule(item.id); }}>重新預約取件</Button><Button kind="ghost" icon={HandHeart} onClick={() => { close(); onOpenConsent(item.id); }}>同意不再取回</Button></div>}
        </section>}
        <section><h3>交接與處理紀錄</h3><div className="history-list">{(item.history || []).map((entry, index) => <div key={`${entry.time}-${index}`}><span>{entry.time}</span><b>{entry.text}</b></div>)}</div></section>
        {item.handlingMethod && <section><h3>最終處理結果</h3><div className="detail-grid"><span>處理方式</span><b>{item.handlingMethod}</b><span>處理紀錄</span><b>{item.processingRecord}</b></div></section>}
      </div>
      <div className="modal-actions">
        {role === 'admin' && item.status === '待入庫確認' && <Button onClick={() => { close(); setPage('space'); }}>前往格位管理入庫</Button>}
        {role === 'admin' && item.status === '暫存中' && <Button onClick={() => onNotifyBuyer(item.id)}>通知買家取件</Button>}
        {role === 'buyer' && item.buyer === DEMO_BUYER && item.status === '等待取件' && <Button icon={Check} onClick={() => update(item.id, { status: '已完成', place: '已完成取件' }, '買家已確認完成取件。')}>確認取件完成</Button>}
        {role === 'buyer' && item.buyer === DEMO_BUYER && item.status === '買家已重新預約' && <Button icon={Check} onClick={() => onCompletePickup(item.id)}>確認已完成取件</Button>}
        {role === 'buyer' && item.status === '上架中' && !item.buyer && <Button icon={ShoppingBag} onClick={() => { onReserve(item.id); close(); }}>預約此商品</Button>}
        {item.overdueCase && isOverdueActive(item) && (role !== 'buyer' || item.buyer === DEMO_BUYER) && <Button kind="outline" onClick={() => { close(); setPage('overdue'); }}>前往逾時處理</Button>}
        {role === 'seller' && item.status === '待入庫確認' && <span className="detail-hint">目前等待住宿組確認預約</span>}
        {role === 'admin' && item.isTestData && item.id === 'DH-2409' && <Button kind="outline" icon={Trash2} onClick={() => onOpenDeleteTest(item.id)}>刪除測試案件</Button>}
      </div>
    </> : name.startsWith('reschedule:') ? (() => {
      const current = items.find(value => value.id === name.split(':')[1]);
      return <><div className="modal-icon"><CalendarDays size={22} /></div><h2>重新預約取件</h2><p className="modal-lede">請選擇住宿組開放的日期與時段。實際補約期限依住宿組通知為準。</p>
        <form className="simple-action-form" onSubmit={event => { event.preventDefault(); onReschedule(current.id, date, slot); }}>
          <label>新的取件日期<input type="date" min={REPORT_DATE} required value={date} onChange={event => setDate(event.target.value)} /></label>
          <label>取件時段<select value={timeSlots.some(value => value.open && value.time === slot) ? slot : timeSlots.find(value => value.open)?.time || ''} onChange={event => setSlot(event.target.value)} disabled={!timeSlots.some(value => value.open)}>{timeSlots.filter(value => value.open).map(value => <option key={value.time}>{value.time}</option>)}</select></label>
          <div className="modal-actions"><Button kind="ghost" onClick={close}>取消</Button><Button type="submit" disabled={!timeSlots.some(value => value.open) || date < REPORT_DATE} icon={Check}>確認補約</Button></div>
        </form>
      </>;
    })() : name.startsWith('seller-return:') ? (() => {
      const current = items.find(value => value.id === name.split(':')[1]);
      return <><div className="modal-icon"><Package size={22} /></div><h2>確認申請取回物品</h2><p className="modal-lede">送出後案件會標示「賣家申請取回，待住宿組確認」。住宿組核對實際取回後才會完成案件。</p><div className="contact-card"><b>{current?.name}</b><span>案件編號：{current?.id}</span><span>原預約時段：{current?.date}・{current?.slot}</span><span>買家如已重新預約或同意物品處理，不能再提出衝突的取回申請。</span></div><div className="modal-actions"><Button kind="ghost" onClick={close}>取消</Button><Button icon={Check} onClick={() => onRetrieve(current.id)}>確認我要取回</Button></div></>;
    })() : name.startsWith('consent:') ? (() => {
      const current = items.find(value => value.id === name.split(':')[1]);
      return <><div className="modal-icon"><HandHeart size={22} /></div><h2>同意由住宿組處理物品</h2><p className="modal-lede">確認後，表示你同意住宿組依實際狀況選擇捐贈或回收，並記錄最終處理結果。此操作不是重新預約，也不能直接取回物品。</p><div className="contact-card"><b>{current?.name}</b><span>案件編號：{current?.id}</span><span>請確認你已了解物品後續將不再由你取回。</span></div><div className="modal-actions"><Button kind="ghost" onClick={close}>取消</Button><Button icon={Check} onClick={() => onConsent(current.id)}>確認同意</Button></div></>;
    })() : null}
  </div></div>;
}

export default App;
