import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownUp, ArrowRight, Bell, Box, CalendarDays, Check, CheckCircle2,
  ChevronDown, ChevronRight, CircleHelp, Clock3, HandHeart, LayoutDashboard,
  ListFilter, Package, Plus, Search, Settings2, ShieldCheck, ShoppingBag,
  Sparkles, UserRound, X
} from 'lucide-react';

const STORAGE_KEY = 'shiguang-dorm-handoff-demo-v2';

const pics = {
  lamp: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=85',
  chair: 'https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=800&q=85',
  books: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=800&q=85',
  fan: 'https://images.unsplash.com/photo-1618941716938-7d5fcf2d5c6b?auto=format&fit=crop&w=800&q=85'
};

const initialItems = [
  {
    id: 'DH-2408', name: '復古金屬檯燈', category: '生活用品', price: 280,
    buyer: '林同學', contact: 'lin.s•••@school.edu', date: '12/26', slot: '14:00–16:00',
    place: 'A 區・03 格', status: '待入庫確認', img: pics.lamp, days: 2, history: []
  },
  {
    id: 'DH-2407', name: '人體工學椅', category: '小型家具', price: 650,
    buyer: '陳同學', contact: 'chen.y•••@school.edu', date: '12/25', slot: '10:00–12:00',
    place: 'A 區・01 格', status: '暫存中', img: pics.chair, days: 4, history: []
  },
  {
    id: 'DH-2406', name: '微積分原文書', category: '書籍', price: 150,
    buyer: '王同學', contact: 'wang.t•••@school.edu', date: '12/24', slot: '14:00–16:00',
    place: 'A 區・02 格', status: '等待取件', img: pics.books, days: 1, history: []
  },
  {
    id: 'DH-2405', name: '桌上循環扇', category: '生活用品', price: 200,
    buyer: '張同學', contact: 'chang.l•••@school.edu', date: '12/22', slot: '16:00–18:00',
    place: 'A 區・04 格', status: '逾時待處理', img: pics.fan, days: 0,
    overdueCase: true, notified: false, buyerDecision: '', newPickupDate: '', newPickupSlot: '',
    handlingMethod: '', processingRecord: '', overdueStep: '待住宿組通知', history: [
      { time: '展示案例', text: '買家超過原取件期限，案件進入逾時處理。' }
    ]
  }
];

const nav = {
  seller: [
    ['總覽', 'home', LayoutDashboard], ['交接案件', 'cases', Package], ['登記交件', 'new', Plus]
  ],
  buyer: [
    ['我的取件', 'home', LayoutDashboard], ['交接進度', 'cases', ArrowDownUp], ['逾時處理', 'overdue', Clock3]
  ],
  admin: [
    ['管理總覽', 'home', LayoutDashboard], ['交接案件', 'cases', Package],
    ['逾時處理', 'overdue', Clock3], ['空間與時段', 'space', Settings2]
  ]
};

const roleInfo = {
  seller: ['賣家', 'SELLER', '提交交件預約並追蹤物品入庫進度'],
  buyer: ['買家', 'BUYER', '掌握取件安排、逾時通知與交接進度'],
  admin: ['住宿組管理者', 'DORM TEAM', '管理暫存空間、交接案件與逾時處理']
};

const overdueActiveStatuses = ['逾時待處理', '已補約取件', '待買家取回', '待住宿組處理'];
const completedStatuses = ['已完成', '已取回物品', '已完成處理'];

function loadItems() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return initialItems;
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) && parsed.length ? parsed : initialItems;
  } catch {
    return initialItems;
  }
}

function formatDate(value) {
  if (!value) return '';
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('zh-TW', { month: 'numeric', day: 'numeric', weekday: 'short' }).format(date);
}

function nowLabel() {
  return new Intl.DateTimeFormat('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
}

function isOverdueActive(item) {
  return Boolean(item.overdueCase) && overdueActiveStatuses.includes(item.status);
}

function statusTone(status) {
  if (['逾時待處理', '待住宿組處理'].includes(status)) return 'red';
  if (['暫存中', '已取回物品', '已完成處理', '已完成'].includes(status)) return 'green';
  if (['等待取件', '待買家取回', '已補約取件'].includes(status)) return 'amber';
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
    <img src={item.img} alt={item.name} />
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

  const schools = [
    { name: '青禾大學', dorm: '晨曦宿舍・展示校區', mark: '青' },
    { name: '松嶺學院', dorm: '松苑宿舍・展示校區', mark: '松' },
    { name: '海風科技大學', dorm: '海棠宿舍・展示校區', mark: '海' }
  ];

  const info = roleInfo[role];
  const activeItems = useMemo(() => items.filter(item =>
    `${item.name} ${item.id} ${item.buyer} ${item.status} ${item.buyerDecision || ''}`.toLowerCase().includes(query.toLowerCase())
  ), [items, query]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch { /* local preview may disable storage */ }
  }, [items]);

  useEffect(() => {
    if (!modal) return undefined;
    const handleKey = event => { if (event.key === 'Escape') setModal(''); };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [modal]);

  const go = target => { setPage(target); setNotice(''); setQuery(''); setSchoolMenu(false); setAccountMenu(false); };
  const updateItem = (id, patch, message) => {
    setItems(current => current.map(item => {
      if (item.id !== id) return item;
      const text = message || `案件狀態更新為：${patch.status || item.status}`;
      return { ...item, ...patch, history: [...(item.history || []), { time: nowLabel(), text }] };
    }));
    setModal('');
    setNotice(message || `案件 ${id} 已更新。`);
  };

  const notifyParties = id => updateItem(id, {
    notified: true, overdueStep: '等待買家回覆'
  }, '已記錄通知買賣雙方；請切換至買家視角選擇後續方式。');

  const reschedulePickup = (id, date, slot) => updateItem(id, {
    status: '已補約取件', overdueStep: '等待補約取件', buyerDecision: '重新預約取件',
    newPickupDate: date, newPickupSlot: slot
  }, '已完成補約，新的取件安排已更新。');

  const requestReturn = id => updateItem(id, {
    status: '待買家取回', overdueStep: '等待買家取回', buyerDecision: '取回物品'
  }, '已提出取回申請，等待住宿組確認取回。');

  const consentDisposal = id => updateItem(id, {
    status: '待住宿組處理', overdueStep: '等待住宿組最終處理', buyerDecision: '同意捐贈／回收', buyerConsentAt: nowLabel()
  }, '已記錄買家同意由住宿組捐贈或回收。');

  const confirmReturn = id => updateItem(id, {
    status: '已取回物品', overdueStep: '已結案', place: '已由買家取回', completedAt: nowLabel()
  }, '住宿組已確認物品取回，逾時案件結案。');

  const finalizeDisposal = (id, method, record) => updateItem(id, {
    status: '已完成處理', overdueStep: '已結案', handlingMethod: method,
    processingRecord: record.trim(), place: method === '捐贈' ? '已完成捐贈' : '已完成回收', completedAt: nowLabel()
  }, `住宿組已完成${method}並記錄處理結果。`);

  const completeRescheduledPickup = id => updateItem(id, {
    status: '已完成', overdueStep: '已結案', place: '已完成取件', completedAt: nowLabel()
  }, '買家已確認完成補約取件，案件結案。');

  const resetOverdueDemo = () => {
    const original = initialItems.find(item => item.id === 'DH-2405');
    setItems(current => current.map(item => item.id === 'DH-2405' ? { ...original, history: [...original.history] } : item));
    setNotice('DH-2405 逾時展示案件已重設，可以重新演示。');
  };

  const createItem = form => {
    const existingIds = items.map(item => Number(item.id.replace('DH-', ''))).filter(Number.isFinite);
    const id = `DH-${Math.max(2408, ...existingIds) + 1}`;
    const categoryImages = form.category === '書籍' ? pics.books : form.category.includes('家具') ? pics.chair : pics.lamp;
    setItems(current => [{
      id, ...form, img: categoryImages, status: '待入庫確認', place: '待住宿組安排', days: 2,
      history: [{ time: nowLabel(), text: '賣家已提交交件預約，等待住宿組確認。' }]
    }, ...current]);
    setNotice('交件資料已送出，等待住宿組確認。');
    go('cases');
  };

  const openDetail = id => setModal(`detail:${id}`);
  const currentOverdueItems = items.filter(item => item.overdueCase);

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
          <label className="role-picker"><UserRound size={15} />
            <select value={role} onChange={event => { setRole(event.target.value); setPage('home'); setQuery(''); setNotice('已切換展示角色。'); }} aria-label="切換展示角色">
              <option value="seller">賣家視角</option><option value="buyer">買家視角</option><option value="admin">住宿組管理者視角</option>
            </select><ChevronDown size={14} />
          </label>
          <button className="icon-btn bell" onClick={() => go('overdue')} aria-label="查看逾時提醒"><Bell size={18} /><i /></button>
          <div className="top-avatar">{role === 'seller' ? '周' : role === 'buyer' ? '張' : '宿'}</div>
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
          ? <NewForm onCancel={() => go('home')} onSubmit={createItem} />
          : page === 'space'
            ? <SpacePage onNotice={setNotice} />
            : page === 'overdue'
              ? <OverduePage
                  role={role} items={currentOverdueItems} onNotify={notifyParties}
                  onReschedule={id => setModal(`reschedule:${id}`)}
                  onRetrieve={id => setModal(`retrieve:${id}`)}
                  onConsent={id => setModal(`consent:${id}`)}
                  onConfirmReturn={confirmReturn} onFinalize={finalizeDisposal}
                  onCompletePickup={completeRescheduledPickup} onOpenDetail={openDetail}
                  onReset={resetOverdueDemo}
                />
              : page === 'cases'
                ? <CasesPage role={role} items={activeItems} query={query} setQuery={setQuery} update={updateItem} setModal={setModal} setPage={go} />
                : <Dashboard role={role} items={items} setPage={go} setModal={setModal} school={schools[school]} />}
      </div>
    </main>

    {modal && <Modal
      name={modal} close={() => setModal('')} items={items} role={role} update={updateItem} setPage={go}
      onReschedule={reschedulePickup} onRetrieve={requestReturn} onConsent={consentDisposal}
      onCompletePickup={completeRescheduledPickup}
    />}
    <nav className="mobile-nav" aria-label="主要導覽">
      {nav[role].slice(0, 4).map(([label, id, Icon]) => <button key={id} className={page === id ? 'selected' : ''} onClick={() => go(id)}><Icon size={18} /><span>{label}</span></button>)}
    </nav>
  </div>;
}

function Dashboard({ role, items, setPage, setModal, school }) {
  const overdueItems = items.filter(item => item.overdueCase && overdueActiveStatuses.includes(item.status));
  const visibleItems = role === 'seller'
    ? items.filter(item => !['已完成', '已取回物品', '已完成處理'].includes(item.status)).slice(0, 3)
    : role === 'buyer'
      ? items.filter(item => item.buyer === '張同學' || item.overdueCase).slice(0, 3)
      : items.slice(0, 3);

  const cards = role === 'admin' ? [
    ['暫存使用量', '8 / 12', '格位使用中', 'space', Box, 'blue'],
    ['待確認交件', String(items.filter(item => item.status === '待入庫確認').length), '件待核對', 'cases', Package, 'violet'],
    ['等待取件', String(items.filter(item => item.status === '等待取件' || item.status === '已補約取件').length), '件已完成入庫', 'cases', ShoppingBag, 'green'],
    ['逾時案件', String(overdueItems.length), '件需要處理', 'overdue', Clock3, 'orange']
  ] : role === 'buyer' ? [
    ['待取件物品', String(items.filter(item => item.buyer === '張同學' && ['等待取件', '已補約取件', '待買家取回'].includes(item.status)).length), '件已安排或待取回', 'cases', ShoppingBag, 'blue'],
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
        <div className="hero-box"><img src={role === 'buyer' ? pics.books : role === 'admin' ? pics.chair : pics.lamp} alt="交接物品" /><span><Check size={15} /> 交接有安排</span></div>
        <div className="float-card"><span className="float-check"><Check size={14} /></span><div><b>流程順利進行中</b><small>校園交接服務為你接力</small></div></div>
        <div className="spark s1">✳</div><div className="spark s2">✦</div>
      </div>
    </section>

    {role === 'buyer' && overdueItems.some(item => item.notified && item.status === '逾時待處理') && <button className="overdue-alert" onClick={() => setPage('overdue')}>
      <Clock3 size={18} /><span><b>有逾時案件需要你選擇後續安排</b><small>可重新預約、取回物品，或同意由住宿組捐贈／回收。</small></span><ChevronRight size={17} />
    </button>}

    <div className="section-heading"><div><h2>{role === 'admin' ? '管理概況' : role === 'buyer' ? '取件一覽' : '本週交接概況'}</h2><p>即時掌握案件狀態與下一步</p></div><span className="today"><CalendarDays size={15} /> 12 月 26 日・週六</span></div>
    <div className="stat-grid">{cards.map(([label, value, sub, target, Icon, color]) => <button key={label} className="stat-card" onClick={() => setPage(target)}>
      <div className={`stat-icon ${color}`}><Icon size={18} /></div><div className="stat-info"><span>{label}</span><strong>{value}</strong><small>{sub}</small></div><ChevronRight className="stat-arrow" size={16} />
    </button>)}</div>

    <div className="two-col">
      <section className="panel"><div className="panel-head"><div><h3>{role === 'buyer' ? '為你安排的取件' : role === 'admin' ? '近期待處理案件' : '近期交接案件'}</h3><p>{role === 'buyer' ? '查看取件期限與目前進度' : role === 'admin' ? '確認入庫、取件或逾時事項' : '每一筆案件都有清楚的下一步'}</p></div><button className="text-link" onClick={() => setPage('cases')}>查看全部 <ArrowRight size={15} /></button></div>
        <div className="product-list">{visibleItems.map(item => <Product key={item.id} item={item} compact onOpen={() => setModal(`detail:${item.id}`)} />)}</div>
      </section>
      <section className="panel timeline-panel"><div className="panel-head"><div><h3>{role === 'admin' ? '今日值班提醒' : '交接流程小抄'}</h3><p>{school?.name}・展示流程</p></div><div className="mini-illustration"><Box size={17} /></div></div>
        <div className="mini-timeline">{[['01', '賣家登記交件', '填妥商品及買家資料'], ['02', '住宿組確認入庫', '核對物品與暫存位置'], ['03', '買家確認取件', '依安排取件並完成交接']].map(([number, title, description], index) => <div className="mini-step" key={number}><span className={index === 0 ? 'done' : ''}>{index === 0 ? <Check size={13} /> : number}</span><div><b>{title}</b><small>{description}</small></div>{index < 2 && <div className="step-line" />}</div>)}</div>
        {role === 'admin' && overdueItems.length > 0 && <button className="reminder" onClick={() => setPage('overdue')}><Clock3 size={16} /><span><b>有 {overdueItems.length} 件逾時案件需要處理</b><small>通知雙方並記錄買家的後續選擇</small></span><ChevronRight size={16} /></button>}
      </section>
    </div>
    <section className="process-strip"><div><div className="process-icon"><ShieldCheck size={21} /></div><span><b>交易由你們談妥，交接由我們接力</b><small>拾光補上交件、暫存與取件流程，不取代既有交易平台。</small></span></div><button onClick={() => setModal('guide')}>了解服務流程 <ArrowRight size={15} /></button></section>
  </>;
}

function NewForm({ onCancel, onSubmit }) {
  const [value, setValue] = useState({ name: '', category: '生活用品', price: '', buyer: '', contact: '', date: '2026-12-26', slot: '14:00–16:00' });
  const large = value.category === '大型家具';
  const set = (key, next) => setValue(current => ({ ...current, [key]: next }));
  return <div className="form-layout"><section className="panel form-panel">
    <div className="form-intro"><div className="stat-icon blue"><Package size={19} /></div><div><h3>交件資料</h3><p>填寫交易談妥後的物品與聯絡資訊</p></div></div>
    {large && <div className="alert warning"><CircleHelp size={17} /><span><b>大型家具不適用暫存交接</b><small>請由買賣雙方自行安排時間與搬運方式。</small></span></div>}
    <form onSubmit={event => { event.preventDefault(); if (!large) onSubmit({ ...value, price: Number(value.price || 0), date: formatDate(value.date) }); }}>
      <label>商品名稱 <em>*</em><input required placeholder="例如：復古金屬檯燈" value={value.name} onChange={event => set('name', event.target.value)} /></label>
      <div className="form-row">
        <label>商品類型 <em>*</em><select value={value.category} onChange={event => set('category', event.target.value)}><option>生活用品</option><option>書籍</option><option>3C 配件</option><option>小型家具</option><option>大型家具</option></select></label>
        <label>交易金額 <span className="optional">選填</span><div className="input-prefix"><span>NT$</span><input type="number" min="0" placeholder="0" value={value.price} onChange={event => set('price', event.target.value)} /></div></label>
      </div>
      <label>買家姓名或稱呼 <em>*</em><input required placeholder="例如：張同學" value={value.buyer} onChange={event => set('buyer', event.target.value)} /></label>
      <label>買家聯絡方式 <em>*</em><input required placeholder="校園信箱或電話" value={value.contact} onChange={event => set('contact', event.target.value)} /><small className="help">僅供本次交接聯繫，畫面以模擬資料展示。</small></label>
      <div className="form-divider" />
      <div className="form-intro"><div className="stat-icon violet"><CalendarDays size={19} /></div><div><h3>預約交件時段</h3><p>以下為展示用時段與暫存狀況</p></div></div>
      <div className="form-row"><label>預計交件日期<input type="date" required value={value.date} onChange={event => set('date', event.target.value)} /></label><label>開放時段<select value={value.slot} onChange={event => set('slot', event.target.value)}><option>10:00–12:00</option><option>14:00–16:00</option><option>16:00–18:00</option></select></label></div>
      <div className="capacity"><div className="capacity-icon"><Box size={17} /></div><span><b>展示暫存狀況：尚有 4 個位置</b><small>實際空位與時段以管理端設定為準</small></span><Tag tone="green">可預約</Tag></div>
      <div className="form-actions"><Button kind="ghost" onClick={onCancel}>取消</Button><Button type="submit" icon={ArrowRight} disabled={large}>送出交件預約</Button></div>
    </form>
  </section><aside className="form-aside"><div className="side-preview"><span className="eyebrow">HANDOFF CHECKLIST</span><h3>送出前確認</h3>{['交易已由雙方談妥', '買家聯絡資訊正確', '物品可由一人搬運', '可於預約時段交件'].map((text, index) => <div key={text}><span>{index + 1}</span>{text}</div>)}<div className="notice-box"><ShieldCheck size={18} /><p>交件後由住宿組確認物品入庫，完成後再通知買家取件。</p></div></div><img className="aside-image" src={pics.lamp} alt="校園物品交接" /><div className="image-caption"><Sparkles size={14} /> 讓好物，繼續陪伴下一段生活</div></aside></div>;
}

function CasesPage({ role, items, query, setQuery, update, setModal, setPage }) {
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
        <button className="table-product" onClick={() => setModal(`detail:${item.id}`)}><img src={item.img} alt={item.name} /><span><b>{item.name}</b><small>{item.id}　·　NT$ {item.price}</small></span></button>
        <div className="party"><b>{role === 'buyer' ? '周以安（賣家）' : role === 'seller' ? item.buyer : `周以安 → ${item.buyer}`}</b><small>校園交接預約</small></div>
        <div className="arrange"><b><CalendarDays size={14} />{item.newPickupDate ? formatDate(item.newPickupDate) : item.date}</b><small><Clock3 size={13} />{item.newPickupSlot || item.slot} {item.place !== '待住宿組安排' && `· ${item.place}`}</small></div>
        <div><Tag tone={statusTone(item.status)}>{item.status}</Tag></div>
        <div className="row-actions"><button className="view-button" onClick={() => setModal(`detail:${item.id}`)}>詳情 <ChevronRight size={14} /></button>
          {role === 'admin' && item.status === '待入庫確認' && <button className="small-action" onClick={() => update(item.id, { status: '暫存中', place: 'A 區・05 格' }, '住宿組已確認物品入庫。')}>確認入庫</button>}
          {role === 'admin' && item.status === '暫存中' && <button className="view-button" onClick={() => update(item.id, { status: '等待取件' }, '已記錄通知買家取件。')}>通知買家 <ChevronRight size={14} /></button>}
          {role === 'buyer' && item.status === '等待取件' && <button className="small-action green-action" onClick={() => update(item.id, { status: '已完成', place: '已完成取件' }, '買家已確認完成取件。')}>確認取件</button>}
          {role === 'admin' && isOverdueActive(item) && <button className="small-action orange-action" onClick={() => setPage('overdue')}>處理案件</button>}
          {role === 'buyer' && isOverdueActive(item) && <button className="small-action orange-action" onClick={() => setPage('overdue')}>選擇處理方式</button>}
        </div>
      </div>)}
    </div>
    {filtered.length === 0 && <div className="empty-state"><Package size={30} /><b>目前沒有符合條件的案件</b><span>試試其他狀態或搜尋關鍵字</span></div>}
    <div className="prototype-note"><CircleHelp size={16} /> 案件資料及操作紀錄儲存在目前瀏覽器，供前端展示使用；並未連接正式後端。</div>
  </>;
}

function OverduePage({ role, items, onNotify, onReschedule, onRetrieve, onConsent, onConfirmReturn, onFinalize, onCompletePickup, onOpenDetail, onReset }) {
  const active = items.filter(isOverdueActive);
  const resolved = items.filter(item => item.overdueCase && completedStatuses.includes(item.status));
  return <div className="overdue-page">
    <section className="overdue-intro"><div className="overdue-intro-icon"><Clock3 size={21} /></div><div><h2>{role === 'buyer' ? '逾時案件通知' : '逾時案件處理清單'}</h2><p>{role === 'buyer' ? '查看住宿組通知，選擇後續取件或物品處理方式。' : '通知買賣雙方後，依買家回覆完成補約、取回或物品處理。'}</p></div>
      {role === 'admin' && <Button kind="outline" onClick={onReset}>重設展示案例</Button>}
    </section>
    {active.length === 0 && <div className="empty-state"><CheckCircle2 size={30} /><b>目前沒有待處理的逾時案件</b><span>已完成案件可在下方查看。</span></div>}
    {active.map(item => role === 'buyer'
      ? <BuyerOverdueCard key={item.id} item={item} onReschedule={onReschedule} onRetrieve={onRetrieve} onConsent={onConsent} onCompletePickup={onCompletePickup} onOpenDetail={onOpenDetail} />
      : <AdminOverdueCard key={item.id} item={item} onNotify={onNotify} onConfirmReturn={onConfirmReturn} onFinalize={onFinalize} onOpenDetail={onOpenDetail} />
    )}
    {resolved.length > 0 && <section className="panel resolved-panel"><div className="panel-head"><div><h3>已完成處理的逾時案件</h3><p>保留最終處理結果，方便報告時說明。</p></div></div>
      {resolved.map(item => <div className="resolved-row" key={item.id}><div><b>{item.name}</b><small>{item.id} · {item.buyer}</small></div><Tag tone="green">{item.status}</Tag><span>{item.handlingMethod ? `處理方式：${item.handlingMethod}` : '買家已取回／完成取件'}</span><button className="view-button" onClick={() => onOpenDetail(item.id)}>查看紀錄 <ChevronRight size={14} /></button></div>)}
    </section>}
    <div className="prototype-note"><CircleHelp size={16} /> 本頁為前端流程展示；通知以狀態與操作紀錄呈現，沒有實際發送簡訊或電子郵件。</div>
  </div>;
}

function BuyerOverdueCard({ item, onReschedule, onRetrieve, onConsent, onCompletePickup, onOpenDetail }) {
  return <section className="panel overdue-card buyer-overdue-card">
    <div className="overdue-card-head"><div className="overdue-product"><img src={item.img} alt={item.name} /><div><span className="eyebrow">OVERDUE CASE · {item.id}</span><h3>{item.name}</h3><p>賣家：周以安　·　原取件安排：{item.date} {item.slot}</p></div></div><Tag tone={statusTone(item.status)}>{item.status}</Tag></div>
    <div className="overdue-summary"><div><span>原暫存位置</span><b>{item.place}</b></div><div><span>住宿組通知</span><b>{item.notified ? '已通知買賣雙方' : '尚未通知'}</b></div><div><span>目前選擇</span><b>{item.buyerDecision || '尚未選擇'}</b></div></div>
    {!item.notified && item.status === '逾時待處理' && <div className="decision-wait"><Clock3 size={17} /><span><b>等待住宿組通知</b><small>住宿組通知買賣雙方後，你就可以選擇補約、取回或同意捐贈／回收。</small></span></div>}
    {item.notified && item.status === '逾時待處理' && <div className="buyer-decision-area"><div><b>請選擇後續處理方式</b><p>你可以重新安排取件、取回物品，或同意由住宿組協助捐贈／回收。</p></div><div className="overdue-actions"><Button icon={CalendarDays} onClick={() => onReschedule(item.id)}>重新預約取件</Button><Button kind="outline" icon={Package} onClick={() => onRetrieve(item.id)}>我要取回物品</Button><Button kind="ghost" icon={HandHeart} onClick={() => onConsent(item.id)}>同意捐贈／回收</Button></div></div>}
    {item.status === '已補約取件' && <div className="decision-wait success"><CalendarDays size={17} /><span><b>已完成補約：{formatDate(item.newPickupDate)}・{item.newPickupSlot}</b><small>到新的取件時段完成領取後，請確認取件完成。</small></span><Button icon={Check} onClick={() => onCompletePickup(item.id)}>確認已完成取件</Button></div>}
    {item.status === '待買家取回' && <div className="decision-wait"><Package size={17} /><span><b>已提出取回申請</b><small>請依住宿組聯繫安排取回物品，取回後由住宿組確認結案。</small></span></div>}
    {item.status === '待住宿組處理' && <div className="decision-wait success"><HandHeart size={17} /><span><b>已同意住宿組協助捐贈／回收</b><small>住宿組將選擇處理方式並記錄最終結果。</small></span></div>}
    {completedStatuses.includes(item.status) && <div className="decision-wait success"><CheckCircle2 size={17} /><span><b>案件已結束</b><small>{item.handlingMethod ? `已完成${item.handlingMethod}。` : '物品已取回或交接完成。'}</small></span></div>}
    <div className="overdue-card-footer"><button className="view-button" onClick={() => onOpenDetail(item.id)}>查看案件紀錄 <ChevronRight size={14} /></button></div>
  </section>;
}

function AdminOverdueCard({ item, onNotify, onConfirmReturn, onFinalize, onOpenDetail }) {
  const [method, setMethod] = useState('捐贈');
  const [record, setRecord] = useState('已取得買家同意，依選定方式完成物品處理。');
  return <section className="panel overdue-card admin-overdue-card">
    <div className="overdue-card-head"><div className="overdue-product"><img src={item.img} alt={item.name} /><div><span className="eyebrow">OVERDUE CASE · {item.id}</span><h3>{item.name}</h3><p>賣家：周以安　·　買家：{item.buyer}　·　原取件：{item.date} {item.slot}</p></div></div><Tag tone={statusTone(item.status)}>{item.status}</Tag></div>
    <div className="overdue-summary"><div><span>原暫存位置</span><b>{item.place}</b></div><div><span>買家通知</span><b>{item.notified ? '已通知' : '待通知'}</b></div><div><span>買家回覆</span><b>{item.buyerDecision || '尚未回覆'}</b></div></div>
    {item.status === '逾時待處理' && !item.notified && <div className="admin-action-area"><div><b>第一步：通知買賣雙方</b><p>記錄已通知買家與賣家；通知後切換至買家視角，讓買家選擇後續方式。</p></div><Button icon={Bell} onClick={() => onNotify(item.id)}>通知買賣雙方</Button></div>}
    {item.status === '逾時待處理' && item.notified && <div className="decision-wait"><Clock3 size={17} /><span><b>已通知雙方，等待買家選擇</b><small>請切換至買家視角，選擇重新預約、取回物品或同意捐贈／回收。</small></span></div>}
    {item.status === '已補約取件' && <div className="decision-wait success"><CalendarDays size={17} /><span><b>買家已補約取件</b><small>新時段：{formatDate(item.newPickupDate)}・{item.newPickupSlot}。等待買家完成取件確認。</small></span></div>}
    {item.status === '待買家取回' && <div className="admin-action-area"><div><b>第二步：確認物品已取回</b><p>買家已選擇自行取回，請於實際取回後由住宿組確認並結案。</p></div><Button icon={Check} onClick={() => onConfirmReturn(item.id)}>確認已取回</Button></div>}
    {item.status === '待住宿組處理' && <form className="disposal-form" onSubmit={event => { event.preventDefault(); onFinalize(item.id, method, record); }}>
      <div><b>第三步：依買家同意完成物品處理</b><p>買家已同意捐贈／回收，請選擇實際方式並留下處理紀錄。</p></div>
      <div className="form-row"><label>處理方式<select value={method} onChange={event => setMethod(event.target.value)}><option value="捐贈">捐贈</option><option value="回收">回收</option></select></label><label>處理紀錄<textarea required value={record} onChange={event => setRecord(event.target.value)} /></label></div>
      <div className="form-actions"><Button type="submit" icon={Check}>確認完成處理</Button></div>
    </form>}
    {completedStatuses.includes(item.status) && <div className="decision-wait success"><CheckCircle2 size={17} /><span><b>案件已結案</b><small>{item.handlingMethod ? `處理方式：${item.handlingMethod}。${item.processingRecord || ''}` : item.status === '已取回物品' ? '物品已由買家取回。' : '交接已完成。'}</small></span></div>}
    <div className="overdue-card-footer"><div className="history-preview">{(item.history || []).slice(-2).map((entry, index) => <small key={`${entry.time}-${index}`}>{entry.time}　{entry.text}</small>)}</div><button className="view-button" onClick={() => onOpenDetail(item.id)}>查看完整紀錄 <ChevronRight size={14} /></button></div>
  </section>;
}

function SpacePage({ onNotice }) {
  const [slots, setSlots] = useState([
    { time: '10:00–12:00', open: true, used: 2 }, { time: '14:00–16:00', open: true, used: 4 }, { time: '16:00–18:00', open: false, used: 0 }
  ]);
  return <><div className="space-summary"><section className="panel capacity-panel"><div className="panel-head"><div><h3>暫存空間使用概況</h3><p>目前空間配置・展示用模擬資料</p></div><div className="stat-icon blue"><Box size={19} /></div></div>
    <div className="capacity-numbers"><strong>8<span> / 12</span></strong><span>格位使用中</span><Tag tone="green">尚有 4 格</Tag></div><div className="progress"><span style={{ width: '66%' }} /></div><div className="progress-label"><span>已使用 8 格</span><span>展示容量 12 格</span></div>
    <div className="slot-grid">{Array.from({ length: 12 }, (_, index) => <div key={index} className={index < 8 ? 'occupied' : 'vacant'} title={`A 區・${String(index + 1).padStart(2, '0')} 格`}>{index < 8 ? <Package size={14} /> : <span>{String(index + 1).padStart(2, '0')}</span>}</div>)}</div><div className="legend"><span><i className="occupied" />使用中</span><span><i />可使用</span></div>
  </section><section className="panel hours-panel"><div className="panel-head"><div><h3>今日開放時段</h3><p>12 月 26 日・週六</p></div><Button kind="outline" icon={Settings2} onClick={() => onNotice('時段設定為展示操作；此項不會連接正式預約資料。')}>編輯時段</Button></div>
    {slots.map((slot, index) => <div className="hour-row" key={slot.time}><div className="hour-icon"><Clock3 size={16} /></div><span><b>{slot.time}</b><small>{slot.used} 件預約 / 展示時段</small></span><label className="switch"><input type="checkbox" checked={slot.open} onChange={event => setSlots(current => current.map((value, itemIndex) => itemIndex === index ? { ...value, open: event.target.checked } : value))} /><span /></label></div>)}
    <div className="hours-tip"><CircleHelp size={15} /> 每日開放安排為介面展示內容，可依實際規劃調整。</div></section></div>
    <section className="panel"><div className="panel-head"><div><h3>暫存管理提醒</h3><p>協助值班人員快速掌握空間狀況</p></div></div><div className="space-reminders"><div><div className="reminder-dot blue-dot" /><span><b>依案件狀態更新格位</b><small>物品完成取件後，將展示格位標示為可使用。</small></span></div><div><div className="reminder-dot amber-dot" /><span><b>額滿時暫停預約</b><small>空位釋出前，賣家端顯示等待空位提示。</small></span></div><div><div className="reminder-dot violet-dot" /><span><b>大型家具不進入暫存流程</b><small>登記時顯示分流提示，由買賣雙方自行安排搬運。</small></span></div></div></section></>;
}

function Modal({ name, close, items, role, update, setPage, onReschedule, onRetrieve, onConsent, onCompletePickup }) {
  const detail = name.startsWith('detail:');
  const item = detail ? items.find(value => value.id === name.split(':')[1]) : null;
  const [date, setDate] = useState('2026-12-27');
  const [slot, setSlot] = useState('10:00–12:00');
  if (detail && !item) return null;

  return <div className="modal-backdrop" onClick={close}><div className={`modal ${detail ? 'detail-modal' : ''}`} onClick={event => event.stopPropagation()}>
    <button className="modal-x" onClick={close} aria-label="關閉"><X size={18} /></button>
    {name === 'guide' ? <><div className="modal-icon"><ShieldCheck size={22} /></div><h2>讓交接，一步一步完成</h2><p className="modal-lede">交易談妥後，賣家先交件，買家再依安排取件；若逾時，住宿組通知雙方並依買家選擇處理。</p>
      <div className="guide-list">{[['1', '賣家登記交件', '填寫商品、買家聯絡方式與交件時段'], ['2', '住宿組確認入庫', '核對物品並更新暫存位置'], ['3', '買家收到取件安排', '查看取件位置、時段與期限'], ['4', '逾時案件協調', '通知雙方，由買家補約、取回或同意捐贈／回收'], ['5', '完成交接或處理', '確認取件或記錄物品最終處理結果']].map(([number, title, description]) => <div key={number}><span>{number}</span><section><b>{title}</b><small>{description}</small></section></div>)}</div><Button onClick={close}>了解</Button>
    </> : detail ? <>
      <div className="detail-hero"><img src={item.img} alt={item.name} /><div><Tag tone={statusTone(item.status)}>{item.status}</Tag><h2>{item.name}</h2><p>{item.category}　·　案件 {item.id}</p><strong>NT$ {item.price}</strong></div></div>
      <div className="detail-sections"><section><h3>交易資訊</h3><div className="detail-grid"><span>買家</span><b>{item.buyer}</b><span>聯絡方式</span><b>{item.contact}</b></div></section>
        <section><h3>交接安排</h3><div className="detail-grid"><span>原取件安排</span><b>{item.date}・{item.slot}</b><span>暫存位置</span><b>{item.place}</b><span>補約取件</span><b>{item.newPickupDate ? `${formatDate(item.newPickupDate)}・${item.newPickupSlot}` : '尚未補約'}</b></div></section>
        <section><h3>交接與處理紀錄</h3><div className="history-list">{(item.history || []).map((entry, index) => <div key={`${entry.time}-${index}`}><span>{entry.time}</span><b>{entry.text}</b></div>)}</div></section>
        {item.handlingMethod && <section><h3>最終處理結果</h3><div className="detail-grid"><span>處理方式</span><b>{item.handlingMethod}</b><span>處理紀錄</span><b>{item.processingRecord}</b></div></section>}
      </div>
      <div className="modal-actions">
        {role === 'admin' && item.status === '待入庫確認' && <Button onClick={() => update(item.id, { status: '暫存中', place: 'A 區・05 格' }, '住宿組已確認物品入庫。')}>確認入庫</Button>}
        {role === 'admin' && item.status === '暫存中' && <Button onClick={() => update(item.id, { status: '等待取件' }, '已記錄通知買家取件。')}>通知買家取件</Button>}
        {role === 'buyer' && item.status === '等待取件' && <Button icon={Check} onClick={() => update(item.id, { status: '已完成', place: '已完成取件' }, '買家已確認完成取件。')}>確認取件完成</Button>}
        {role === 'buyer' && item.status === '已補約取件' && <Button icon={Check} onClick={() => onCompletePickup(item.id)}>確認已完成取件</Button>}
        {item.overdueCase && isOverdueActive(item) && <Button kind="outline" onClick={() => { close(); setPage('overdue'); }}>前往逾時處理</Button>}
        {role === 'seller' && item.status === '待入庫確認' && <span className="detail-hint">目前等待住宿組確認預約</span>}
      </div>
    </> : name.startsWith('reschedule:') ? (() => {
      const current = items.find(value => value.id === name.split(':')[1]);
      return <><div className="modal-icon"><CalendarDays size={22} /></div><h2>重新預約取件</h2><p className="modal-lede">請選擇住宿組開放的日期與時段。實際補約期限依住宿組通知為準。</p>
        <form className="simple-action-form" onSubmit={event => { event.preventDefault(); onReschedule(current.id, date, slot); }}>
          <label>新的取件日期<input type="date" required value={date} onChange={event => setDate(event.target.value)} /></label>
          <label>取件時段<select value={slot} onChange={event => setSlot(event.target.value)}><option>10:00–12:00</option><option>14:00–16:00</option><option>16:00–18:00</option></select></label>
          <div className="modal-actions"><Button kind="ghost" onClick={close}>取消</Button><Button type="submit" icon={Check}>確認補約</Button></div>
        </form>
      </>;
    })() : name.startsWith('retrieve:') ? (() => {
      const current = items.find(value => value.id === name.split(':')[1]);
      return <><div className="modal-icon"><Package size={22} /></div><h2>確認取回物品</h2><p className="modal-lede">送出後，住宿組會看到你的取回申請，並在物品實際取回後確認結案。</p><div className="contact-card"><b>{current?.name}</b><span>案件編號：{current?.id}</span><span>暫存位置：{current?.place}</span></div><div className="modal-actions"><Button kind="ghost" onClick={close}>再想一下</Button><Button icon={Check} onClick={() => onRetrieve(current.id)}>確認我要取回</Button></div></>;
    })() : name.startsWith('consent:') ? (() => {
      const current = items.find(value => value.id === name.split(':')[1]);
      return <><div className="modal-icon"><HandHeart size={22} /></div><h2>同意由住宿組處理物品</h2><p className="modal-lede">確認後，表示你同意住宿組依實際狀況選擇捐贈或回收，並記錄最終處理結果。此操作不是重新預約，也不能直接取回物品。</p><div className="contact-card"><b>{current?.name}</b><span>案件編號：{current?.id}</span><span>請確認你已了解物品後續將不再由你取回。</span></div><div className="modal-actions"><Button kind="ghost" onClick={close}>取消</Button><Button icon={Check} onClick={() => onConsent(current.id)}>確認同意</Button></div></>;
    })() : null}
  </div></div>;
}

export default App;
