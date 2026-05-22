import { useState, useEffect, useCallback, useMemo, useRef } from "react";

/* ═══════════════════════════════════════════════════════
   CONSTANTS
═══════════════════════════════════════════════════════ */
const APP = "ProjectFree", VER = "4.0 Pro";
const FY = ["2023-2024","2024-2025","2025-2026","2026-2027","2027-2028"];
const VEH_TYPES = ["Two Wheeler","Three Wheeler","Four Wheeler","Commercial","Tractor","Auto"];
const PAY_MODES = ["Cash","UPI","Bank Transfer","Cheque","NEFT","RTGS","DD"];
const VCH_TYPES = ["Receipt","Payment","Contra","Journal","Sales","Purchase","Memo"];
const RELATIONS = ["Father","Husband","Brother","Sister","Friend","Colleague","Other"];
const MARITAL = ["Single","Married","Widowed","Divorced"];
const EXP_CATS = ["Office Rent","Electricity","Staff Salary","Petrol","Stationery","Maintenance","Miscellaneous"];
const SEED_USERS = [
  {id:"u1",username:"admin",password:"admin123",name:"Administrator",role:"admin",active:true},
  {id:"u2",username:"manager",password:"mgr123",name:"Branch Manager",role:"manager",active:true},
  {id:"u3",username:"staff",password:"staff123",name:"Finance Staff",role:"staff",active:true},
  {id:"u4",username:"agent",password:"agent123",name:"Collection Agent",role:"agent",active:true},
];
const DEF_SETTINGS = {
  company:{name:"Sri Selvavinayaga Auto Finance",address:"No. 12, Main Road",phone:"9876543210",
    email:"",city:"Madurai",fy:"2026-2027",branch:"Main Branch",hpPrefix:"B",state:"Tamil Nadu"},
  receiptPrefix:"RCP",nextRcptNo:184,latePerDay:2,
  smsTpl:"Hi {name}, EMI of Rs.{emi} due on {date}. -{company}",autoSms:false,
};

const fmt = n => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(Number(n)||0);
const fmtN = (n,d=2) => new Intl.NumberFormat("en-IN",{maximumFractionDigits:d}).format(Number(n)||0);
const fmtD = d => {if(!d)return"—";try{return new Date(d).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});}catch{return"—";}};
const tod = () => new Date().toISOString().slice(0,10);
const gid = () => Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const ld = due => {if(!due)return 0;const d=new Date(due);d.setHours(0,0,0,0);const n=new Date();n.setHours(0,0,0,0);return n>d?Math.floor((n-d)/86400000):0;};
const addM = (ds,m) => {if(!ds)return"";const d=new Date(ds);d.setMonth(d.getMonth()+m);return d.toISOString().slice(0,10);};

/* ═══════════════════════════════════════════════════════
   STORAGE
═══════════════════════════════════════════════════════ */
const DB = {
  async get(k){try{const r=await window.storage.get(k);return r?JSON.parse(r.value):null;}catch{return null;}},
  async set(k,v){try{await window.storage.set(k,JSON.stringify(v));}catch{}},
};

/* ═══════════════════════════════════════════════════════
   DESIGN — Express Finance System colors
═══════════════════════════════════════════════════════ */
const C = {
  sb:"#0A1B30",sbH:"rgba(0,0,0,.3)",sbS:"rgba(255,255,255,.06)",
  sbT:"rgba(255,255,255,.6)",sbA:"rgba(255,200,0,.14)",sbAcc:"#FFD600",
  hdr:"#163D20",hdrT:"#7DDBA0",hdrS:"rgba(255,255,255,.35)",
  rcBg:"#8EC8B0",rcBdr:"#3A9B6F",rcHdr:"#2A7A50",rcBody:"#A8D5C0",
  stlBg:"#7ABFAA",
  srBg:"#5A9E88",
  vcBg:"#D4956A",
  bg:"#E4EBF2",white:"#FFFFFF",
  bdr:"#C2D0DB",tx:"#152535",txM:"#3A5068",txMt:"#617A8E",
  green:"#15803D",gLt:"#DCFCE7",
  red:"#B91C1C",rLt:"#FEE2E2",
  blue:"#1D4ED8",bLt:"#DBEAFE",
  amber:"#D97706",aLt:"#FEF3C7",
  purple:"#6D28D9",pLt:"#EDE9FE",
  str:"#F5F8FC",hov:"#EBF4FF",
  navBtn:"#1B6B3A",navBtnT:"#ffffff",
};

const GCS = `
@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600&family=IBM+Plex+Sans:wght@400;500;600;700;800&display=swap');
*{box-sizing:border-box;margin:0;padding:0;}
body{font-family:'IBM Plex Sans',sans-serif;}
::-webkit-scrollbar{width:5px;height:5px;}
::-webkit-scrollbar-thumb{background:rgba(0,0,0,.2);border-radius:6px;}
.tr:hover td{background:#EBF4FF!important;}
.nb:hover{background:rgba(255,255,255,.07)!important;color:rgba(255,255,255,.9)!important;}
.btn:hover{opacity:.85;}
.form-inp:focus{border-color:#3A9B6F!important;outline:none;}
@media print{.np{display:none!important;}}
`;

/* ═══════════════════════════════════════════════════════
   ATOMS
═══════════════════════════════════════════════════════ */
const Inp = ({v,on,type="text",ph,ro,rows,sx={},cls=""}) => {
  const base = {width:"100%",padding:"4px 7px",border:`1.5px solid ${C.bdr}`,borderRadius:3,
    fontSize:12,color:C.tx,background:ro?"#E8EEF4":C.white,outline:"none",
    fontFamily:"'IBM Plex Sans',sans-serif",...sx};
  return rows
    ? <textarea value={v||""} onChange={on} placeholder={ph} readOnly={ro} rows={rows}
        className={`form-inp ${cls}`} style={{...base,resize:"vertical"}}/>
    : <input value={v||""} onChange={on} type={type} placeholder={ph} readOnly={ro}
        className={`form-inp ${cls}`} style={base}/>;
};
const Sel = ({v,on,opts,sx={}}) => (
  <select value={v||""} onChange={on} className="form-inp"
    style={{width:"100%",padding:"4px 7px",border:`1.5px solid ${C.bdr}`,borderRadius:3,
      fontSize:12,color:C.tx,background:C.white,outline:"none",fontFamily:"inherit",...sx}}>
    {opts.map(o=><option key={o.value??o} value={o.value??o}>{o.label??o}</option>)}
  </select>
);
const Lb = ({c,bold}) => (
  <label style={{display:"block",fontSize:10,fontWeight:bold?700:600,color:bold?C.tx:C.txMt,
    marginBottom:2,textTransform:"uppercase",letterSpacing:".05em"}}>{c}</label>
);
const Fd = ({label,children,span,bold}) => (
  <div style={{gridColumn:span?`span ${span}`:undefined}}>
    <Lb c={label} bold={bold}/>{children}
  </div>
);
const Bt = ({c,on,v="primary",sm,dis,sx={},title}) => {
  const bg = {primary:C.amber,success:C.green,danger:C.red,info:C.blue,
    purple:C.purple,outline:"transparent",secondary:"#D0DCE8",nav:C.navBtn}[v]||C.amber;
  const co = v==="outline"||v==="secondary"?C.tx:C.white;
  return <button onClick={on} disabled={dis} title={title} className="btn"
    style={{border:v==="outline"?`1.5px solid ${C.bdr}`:"none",borderRadius:4,
      padding:sm?"3px 10px":"6px 13px",fontSize:sm?11:12,fontWeight:700,
      cursor:dis?"not-allowed":"pointer",background:dis?"#C5D2DB":bg,
      color:dis?"#8A9BAA":co,fontFamily:"inherit",whiteSpace:"nowrap",
      opacity:dis?.7:1,...sx}}>{c}</button>;
};
const Bdg = ({c,color="gray"}) => {
  const m={green:[C.gLt,"#065F46"],red:[C.rLt,"#991B1B"],amber:[C.aLt,"#92400E"],
    blue:[C.bLt,"#1E40AF"],purple:[C.pLt,"#4C1D95"],gray:["#F1F5F9",C.txM]};
  const[bg,tc]=m[color]||m.gray;
  return <span style={{display:"inline-block",padding:"2px 7px",borderRadius:10,fontSize:10,
    fontWeight:700,background:bg,color:tc,fontFamily:"'IBM Plex Mono',monospace"}}>{c}</span>;
};
const HR = ({m="8px 0"}) => <hr style={{border:"none",borderTop:`1px solid ${C.bdr}`,margin:m}}/>;
const TW = ({children,style={}}) => (
  <div style={{overflowX:"auto",borderRadius:6,border:`1px solid ${C.bdr}`,...style}}>{children}</div>
);
const TH = ({c,r,ct,w}) => (
  <th style={{padding:"6px 8px",background:"#E4EEF7",color:C.txM,fontWeight:700,fontSize:10,
    textTransform:"uppercase",textAlign:r?"right":ct?"center":"left",
    borderBottom:`2px solid ${C.bdr}`,whiteSpace:"nowrap",width:w,
    fontFamily:"'IBM Plex Mono',monospace"}}>{c}</th>
);
const TD = ({c,r,bold,col,sm,mn,ct}) => (
  <td style={{padding:"6px 8px",borderBottom:"1px solid #EEF2F7",color:col||C.tx,
    textAlign:r?"right":ct?"center":"left",fontWeight:bold?700:400,
    fontSize:sm?10:12,verticalAlign:"middle",fontFamily:mn?"'IBM Plex Mono',monospace":"inherit"}}>{c}</td>
);
const SC = ({label,value,sub,color,icon}) => (
  <div style={{background:C.white,borderRadius:7,border:`1px solid ${C.bdr}`,
    padding:"11px 14px",borderLeft:`4px solid ${color}`}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
      <div>
        <p style={{fontSize:9,fontWeight:600,textTransform:"uppercase",letterSpacing:".07em",
          color:C.txMt,margin:"0 0 4px"}}>{label}</p>
        <p style={{fontSize:19,fontWeight:800,color:C.tx,margin:"0 0 2px",
          fontFamily:"'IBM Plex Mono',monospace"}}>{value}</p>
        {sub&&<p style={{fontSize:10,color:C.txMt,margin:0}}>{sub}</p>}
      </div>
      {icon&&<span style={{fontSize:20,opacity:.4}}>{icon}</span>}
    </div>
  </div>
);
const Mo = ({title,sub,onClose,children,width=780,footer,bgColor}) => (
  <div style={{position:"fixed",inset:0,background:"rgba(5,12,25,.62)",zIndex:400,
    display:"flex",alignItems:"center",justifyContent:"center",padding:12}}
    onClick={e=>e.target===e.currentTarget&&onClose()}>
    <div style={{background:C.white,borderRadius:10,width:"100%",maxWidth:width,maxHeight:"95vh",
      overflowY:"auto",boxShadow:"0 28px 80px rgba(0,0,0,.5)",display:"flex",flexDirection:"column"}}>
      <div style={{padding:"10px 16px",background:bgColor||C.hdr,borderRadius:"10px 10px 0 0",
        display:"flex",justifyContent:"space-between",alignItems:"center",flexShrink:0}}>
        <div>
          <div style={{color:"#fff",fontWeight:700,fontSize:14}}>{title}</div>
          {sub&&<div style={{color:C.hdrT,fontSize:11,marginTop:1}}>{sub}</div>}
        </div>
        <button onClick={onClose} style={{background:"none",border:"none",
          color:"rgba(255,255,255,.65)",fontSize:20,cursor:"pointer"}}>✕</button>
      </div>
      <div style={{padding:"14px 18px",overflowY:"auto",flex:1}}>{children}</div>
      {footer&&<div style={{padding:"10px 18px",borderTop:`1px solid ${C.bdr}`,display:"flex",gap:8,
        justifyContent:"flex-end",background:"#F3F6FA",borderRadius:"0 0 10px 10px",flexShrink:0}}>{footer}</div>}
    </div>
  </div>
);

/* ═══════════════════════════════════════════════════════
   CALCULATOR — Ctrl+F12
═══════════════════════════════════════════════════════ */
const Calc = ({onClose}) => {
  const [disp,setDisp]=useState("0"),[prev,setPrev]=useState(null),[op,setOp]=useState(null),[fresh,setFresh]=useState(true),[mem,setMem]=useState(0);
  const press=v=>{
    if(v==="C"){setDisp("0");setPrev(null);setOp(null);setFresh(true);return;}
    if(v==="CE"){setDisp("0");setFresh(true);return;}
    if(v==="±"){setDisp(d=>String(-parseFloat(d)||0));return;}
    if(v==="%"){setDisp(d=>String(parseFloat(d)/100));return;}
    if(v==="M+"){setMem(m=>m+parseFloat(disp));return;}
    if(v==="MR"){setDisp(String(mem));setFresh(false);return;}
    if(v==="MC"){setMem(0);return;}
    if(["+","-","×","÷"].includes(v)){setPrev(parseFloat(disp));setOp(v);setFresh(true);return;}
    if(v==="="){if(prev===null||!op)return;const b=parseFloat(disp);const r=op==="+"?prev+b:op==="-"?prev-b:op==="×"?prev*b:b?prev/b:0;setDisp(String(parseFloat(r.toFixed(10))));setPrev(null);setOp(null);setFresh(true);return;}
    if(v==="."){if(fresh){setDisp("0.");setFresh(false);}else if(!disp.includes("."))setDisp(d=>d+".");return;}
    if(fresh){setDisp(v==="0"?"0":v);setFresh(false);}else setDisp(d=>d==="0"?v:d+v);
  };
  const rows=[["MC","MR","M+","CE"],["C","±","%","÷"],["7","8","9","×"],["4","5","6","-"],["1","2","3","+"],[["0",2],".",["=",1,1]]];
  return (
    <div style={{position:"fixed",bottom:70,right:16,zIndex:700,background:"#1A1A2E",borderRadius:18,
      padding:14,boxShadow:"0 24px 64px rgba(0,0,0,.6)",width:242,userSelect:"none"}}>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:8}}>
        <span style={{color:"#FFD600",fontWeight:700,fontSize:11,fontFamily:"'IBM Plex Mono',monospace"}}>🖩 Calculator <span style={{color:"rgba(255,255,255,.3)",fontSize:9}}>Ctrl+F12</span></span>
        <button onClick={onClose} style={{background:"none",border:"none",color:"#777",cursor:"pointer",fontSize:16}}>✕</button>
      </div>
      <div style={{background:"#000",borderRadius:9,padding:"8px 12px",marginBottom:9}}>
        <div style={{color:"rgba(255,255,255,.3)",fontSize:10,minHeight:14,textAlign:"right",fontFamily:"'IBM Plex Mono',monospace"}}>{mem!==0&&<span>M:{fmtN(mem)} </span>}{prev!==null?`${fmtN(prev,4)} ${op}`:""}</div>
        <div style={{color:"#fff",fontSize:25,fontWeight:300,textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",overflow:"hidden",textOverflow:"ellipsis"}}>{disp}</div>
      </div>
      {rows.map((row,ri)=>(
        <div key={ri} style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:5,marginBottom:5}}>
          {row.map((cell,ci)=>{
            const[label,span,isEq]=Array.isArray(cell)?cell:[cell,1,0];
            const isOp=["+","-","×","÷","="].includes(label);
            const isCl=["C","CE"].includes(label);const isMm=["MC","MR","M+"].includes(label);
            return <button key={ci} onClick={()=>press(label)}
              style={{gridColumn:`span ${span}`,padding:"11px 0",borderRadius:9,border:"none",cursor:"pointer",
                fontSize:14,fontWeight:600,fontFamily:"'IBM Plex Mono',monospace",
                background:isEq?"#FF9500":isOp?"#FF6B35":isCl?"#636366":isMm?"#2C2C3E":"#2C2C2E",
                color:isMm?"rgba(255,255,255,.45)":"#fff"}}>{label}</button>;
          })}
        </div>
      ))}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════
   LOGIN
═══════════════════════════════════════════════════════ */
const Login = ({onLogin,co}) => {
  const [u,setU]=useState(""),[pw,setPw]=useState(""),[err,setErr]=useState(""),[users,setUsr]=useState(SEED_USERS);
  useEffect(()=>{DB.get("pf4_usr").then(d=>d&&setUsr(d));}, []);
  const go=()=>{const usr=users.find(x=>x.username===u&&x.password===pw&&x.active);if(usr){setErr("");onLogin(usr);}else setErr("Invalid credentials.");};
  return (
    <div style={{minHeight:"100vh",background:`linear-gradient(145deg,${C.sb} 0%,#0F2744 55%,#071E10 100%)`,
      display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'IBM Plex Sans',sans-serif"}}>
      <div style={{width:400}}>
        <div style={{textAlign:"center",marginBottom:24}}>
          <div style={{width:60,height:60,background:C.amber,borderRadius:14,display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 12px",fontSize:26,boxShadow:`0 8px 28px ${C.amber}55`}}>🏦</div>
          <h1 style={{color:"#fff",margin:0,fontSize:24,fontWeight:800,letterSpacing:"-.4px"}}>{APP}</h1>
          <p style={{color:C.hdrT,marginTop:5,fontSize:12}}>{co?.name||"Vehicle Finance Management System"}</p>
          {co?.city&&<p style={{color:C.hdrS,fontSize:11,marginTop:2}}>{co.city} · {co.branch||"Main Branch"}</p>}
        </div>
        <div style={{background:C.white,borderRadius:14,padding:"26px 30px",boxShadow:"0 24px 70px rgba(0,0,0,.45)"}}>
          <h2 style={{margin:"0 0 18px",fontSize:15,fontWeight:700}}>Finance Office Login</h2>
          {err&&<div style={{background:C.rLt,color:"#991B1B",padding:"8px 12px",borderRadius:6,fontSize:12,marginBottom:12,fontWeight:600}}>⚠ {err}</div>}
          <Lb c="Username"/><Inp v={u} on={e=>setU(e.target.value)} ph="Enter username" sx={{marginBottom:11}}/>
          <Lb c="Password"/><Inp v={pw} on={e=>setPw(e.target.value)} type="password" ph="Enter password" sx={{marginBottom:18}}/>
          <Bt c="Sign In →" on={go} sx={{width:"100%",padding:"10px",fontSize:14}}/>
          <div style={{marginTop:13,background:"#F4F7FA",borderRadius:8,padding:"9px 12px"}}>
            <p style={{fontSize:9,color:C.txMt,margin:"0 0 3px",fontWeight:700,textTransform:"uppercase",letterSpacing:".07em"}}>Default Credentials</p>
            {SEED_USERS.map(u=><p key={u.id} style={{fontSize:10,color:C.txM,margin:"1px 0",fontFamily:"'IBM Plex Mono',monospace"}}>{u.username}/{u.password} <span style={{color:C.txMt}}>({u.role})</span></p>)}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════
   SIDEBAR
═══════════════════════════════════════════════════════ */
const NAV_TREE = [
  {key:"entry",icon:"📋",label:"Entry",items:[
    {id:"hp_ledger",label:"Hp Ledger",sc:"F7"},
    {id:"hp_receipt",label:"Hp Receipt",sc:"F5"},
    {id:"hl_payment",label:"HL Payment",sc:"F11"},
    {id:"settlement",label:"Settlement",sc:"F6"},
    {id:"reloan",label:"Re-Loan",sc:"Ctrl+F11"},
    {id:"documents",label:"Documents",sc:""},
    {id:"voucher",label:"Voucher",sc:"F9"},
    {id:"postdt",label:"PostDt Cheque",sc:""},
    {id:"seizing",label:"Seizing",sc:""},
  ]},
  {key:"master",icon:"🗂",label:"Master",items:[
    {id:"mst_model",label:"Model",sc:""},{id:"mst_colour",label:"Colour",sc:""},
    {id:"mst_area",label:"Area",sc:""},{id:"mst_broker",label:"Broker",sc:""},
    {id:"mst_agent",label:"Agent",sc:""},{id:"mst_rto",label:"RTO",sc:""},
    {id:"mst_insurer",label:"Insur Company",sc:""},{id:"mst_dealer",label:"Dealer",sc:""},
    {id:"mst_group",label:"Party Group",sc:""},{id:"mst_ledger",label:"Ledger Group",sc:""},
  ]},
  {key:"report",icon:"📊",label:"Report",items:[
    {id:"rpt_due",label:"Current Due List",sc:""},{id:"rpt_party",label:"Party Summary",sc:""},
    {id:"rpt_hist",label:"HP Party History",sc:"F8"},{id:"rpt_demand",label:"Demand Statement",sc:""},
    {id:"rpt_due_analyze",label:"Due Analyze",sc:""},{id:"rpt_collection",label:"Hp And Collection",sc:""},
    {id:"rpt_outstanding",label:"Outstanding",sc:""},{id:"rpt_rcvd",label:"Rcvd Income",sc:""},
    {id:"rpt_interest",label:"Interest Summary",sc:""},{id:"rpt_pnl",label:"Profit & Loss",sc:""},
    {id:"rpt_search",label:"Search Customer",sc:"F2"},
  ]},
  {key:"accounts",icon:"📒",label:"Accounts",items:[
    {id:"acc_cash",label:"Cash Book",sc:"F10"},{id:"acc_day",label:"Day Book",sc:""},
    {id:"acc_ledger",label:"Ledger",sc:""},{id:"acc_expense",label:"Expense Entry",sc:""},
  ]},
  {key:"features",icon:"⚙️",label:"Features",items:[
    {id:"ft_setup",label:"General Setup",sc:""},{id:"ft_voucher_setup",label:"Voucher Setup",sc:""},
    {id:"ft_sms",label:"SMS Setting",sc:""},{id:"ft_autosms",label:"Auto SMS",sc:""},
    {id:"ft_users",label:"User",sc:""},{id:"ft_history",label:"History",sc:""},
    {id:"ft_tally",label:"Tally Updation",sc:""},{id:"ft_calc",label:"Calculator",sc:"Ctrl+F12"},
    {id:"ft_backup",label:"Backup & Restore",sc:""},
  ]},
];
const ALL_PAGES = Object.fromEntries(NAV_TREE.flatMap(s=>s.items.map(i=>[i.id,i.label])));
// Override display labels for specific pages
const PAGE_DISPLAY = {...Object.fromEntries(NAV_TREE.flatMap(s=>s.items.map(i=>[i.id,i.label]))),
  "rpt_hist":"HP Party History — F8",
  "hp_receipt":"HP Receipt Creation — F5",
  "settlement":"Settlement Creation — F6",
  "rpt_search":"Search Customer — F2",
  "hp_ledger":"HP Ledger — F7",
};

const Sidebar = ({page,setPage,user,onLogout,onCalc}) => {
  const [open,setOpen] = useState({entry:true});
  const tog = k => setOpen(o=>({...o,[k]:!o[k]}));
  const can = id => {
    if(["admin","manager"].includes(user.role)) return true;
    if(user.role==="agent") return ["hp_receipt","hp_ledger","rpt_search","rpt_due"].includes(id);
    return !["ft_users","ft_backup","ft_tally"].includes(id);
  };
  return (
    <aside style={{width:210,background:C.sb,display:"flex",flexDirection:"column",
      flexShrink:0,overflowY:"auto",boxShadow:"4px 0 18px rgba(0,0,0,.4)"}}>
      <div style={{padding:"13px 13px 9px",background:C.sbH,borderBottom:`1px solid ${C.sbS}`}}>
        <p style={{color:C.sbAcc,fontWeight:800,fontSize:16,margin:0,fontFamily:"'IBM Plex Mono',monospace"}}>{APP}</p>
        <p style={{color:C.hdrS,fontSize:9,margin:"2px 0 0",textTransform:"uppercase",letterSpacing:".12em"}}>{VER}</p>
      </div>
      <button onClick={()=>setPage("dashboard")} className="nb"
        style={{display:"flex",alignItems:"center",gap:7,width:"100%",border:"none",cursor:"pointer",
          padding:"8px 13px",fontSize:12,fontWeight:700,
          background:page==="dashboard"?C.sbA:"transparent",
          color:page==="dashboard"?C.sbAcc:C.sbT,
          borderLeft:page==="dashboard"?`3px solid ${C.sbAcc}`:"3px solid transparent"}}>
        🏠 Dashboard
      </button>
      <div style={{flex:1}}>
        {NAV_TREE.map(sec=>(
          <div key={sec.key}>
            <button onClick={()=>tog(sec.key)} className="nb"
              style={{display:"flex",alignItems:"center",justifyContent:"space-between",width:"100%",
                border:"none",background:open[sec.key]?C.sbS:"transparent",color:C.sbT,
                padding:"8px 13px",fontSize:12,fontWeight:700,cursor:"pointer"}}>
              <span>{sec.icon} {sec.label}</span>
              <span style={{fontSize:9,opacity:.5}}>{open[sec.key]?"▼":"▶"}</span>
            </button>
            {open[sec.key]&&(
              <div style={{background:"rgba(0,0,0,.15)"}}>
                {sec.items.filter(i=>can(i.id)).map(item=>(
                  <button key={item.id} onClick={()=>setPage(item.id)} className="nb"
                    style={{display:"flex",alignItems:"center",justifyContent:"space-between",width:"100%",
                      border:"none",cursor:"pointer",padding:"5px 12px 5px 24px",fontSize:11,textAlign:"left",
                      background:page===item.id?C.sbA:"transparent",
                      color:page===item.id?C.sbAcc:C.sbT,
                      fontWeight:page===item.id?700:400,
                      borderLeft:page===item.id?`3px solid ${C.sbAcc}`:"3px solid transparent"}}>
                    <span>{item.label}</span>
                    {item.sc&&<span style={{fontSize:8,opacity:.35,fontFamily:"'IBM Plex Mono',monospace"}}>{item.sc}</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      <div style={{padding:"9px 11px",borderTop:`1px solid ${C.sbS}`}}>
        <p style={{color:C.sbT,fontSize:11,margin:"0 0 1px",fontWeight:600}}>{user.name}</p>
        <p style={{color:C.hdrS,fontSize:10,margin:"0 0 7px",textTransform:"capitalize"}}>{user.role}</p>
        <div style={{display:"grid",gridTemplateColumns:"auto 1fr",gap:5}}>
          <Bt c="🖩" on={onCalc} v="secondary" sm/>
          <Bt c="Sign Out" on={onLogout} v="danger" sm sx={{width:"100%"}}/>
        </div>
      </div>
    </aside>
  );
};

/* Keyboard shortcut pill */
const KPill = ({sc,label,active,on}) => (
  <button onClick={on} title={`${label} (${sc})`}
    style={{display:"flex",alignItems:"center",gap:4,background:active?"rgba(255,255,255,.22)":"rgba(255,255,255,.08)",
      border:`1px solid ${active?"rgba(255,255,255,.4)":"rgba(255,255,255,.15)"}`,borderRadius:4,
      padding:"2px 8px",cursor:"pointer",fontFamily:"inherit"}}>
    <span style={{background:"rgba(0,0,0,.35)",color:"#FFD600",fontWeight:800,fontSize:9,
      padding:"1px 5px",borderRadius:3,fontFamily:"'IBM Plex Mono',monospace"}}>{sc}</span>
    <span style={{color:active?"#fff":"rgba(255,255,255,.65)",fontSize:10,fontWeight:active?700:400}}>{label}</span>
  </button>
);

const Topbar = ({page,co,user,setPage}) => (
  <div style={{flexShrink:0}}>
    {/* Main header bar */}
    <header style={{background:C.hdr,padding:"0 15px",height:42,display:"flex",alignItems:"center",
      justifyContent:"space-between",boxShadow:"0 2px 10px rgba(0,0,0,.3)"}}>
      <div style={{display:"flex",alignItems:"center",gap:10}}>
        <span style={{color:"#fff",fontWeight:700,fontSize:13}}>{co?.name||APP}</span>
        {co?.branch&&<span style={{color:C.hdrS,fontSize:11,padding:"2px 7px",background:"rgba(255,255,255,.1)",borderRadius:4}}>{co.branch}</span>}
        <span style={{color:C.hdrS,fontSize:11}}>&rsaquo; {PAGE_DISPLAY[page]||ALL_PAGES[page]||page==="dashboard"?"Dashboard":page}</span>
      </div>
      <div style={{display:"flex",alignItems:"center",gap:12}}>
        <span style={{color:C.hdrS,fontSize:10,fontFamily:"'IBM Plex Mono',monospace"}}>{new Date().toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"})}</span>
        <span style={{color:C.hdrT,fontSize:11,fontWeight:600}}>{user.name}</span>
        <Bdg c={user.role} color={user.role==="admin"?"red":user.role==="manager"?"amber":user.role==="agent"?"blue":"green"}/>
      </div>
    </header>
    {/* Shortcut bar — matches Express Finance System toolbar */}
    <div style={{background:"#1B4D28",borderBottom:"1px solid rgba(255,255,255,.12)",
      padding:"4px 14px",display:"flex",gap:5,alignItems:"center",flexWrap:"wrap"}}>
      <KPill sc="F7" label="HP Ledger"  active={page==="hp_ledger"}    on={()=>setPage("hp_ledger")}/>
      <KPill sc="F5" label="HP Receipt" active={page==="hp_receipt"}   on={()=>setPage("hp_receipt")}/>
      <KPill sc="F6" label="Settlement" active={page==="settlement"}   on={()=>setPage("settlement")}/>
      <KPill sc="F8" label="HP History" active={page==="rpt_hist"}     on={()=>setPage("rpt_hist")}/>
      <KPill sc="F2" label="Search"     active={page==="rpt_search"}   on={()=>setPage("rpt_search")}/>
      <KPill sc="F9" label="Voucher"    active={page==="voucher"}      on={()=>setPage("voucher")}/>
      <KPill sc="F10" label="Cash Book" active={page==="acc_cash"}     on={()=>setPage("acc_cash")}/>
      <KPill sc="F11" label="HL Pymt"   active={page==="hl_payment"}   on={()=>setPage("hl_payment")}/>
      <span style={{color:"rgba(255,255,255,.2)",fontSize:10,margin:"0 2px"}}>|</span>
      <KPill sc="Ctrl+F12" label="Calculator" active={false} on={()=>{}}/>
      <div style={{marginLeft:"auto",color:"rgba(255,255,255,.35)",fontSize:9,fontFamily:"'IBM Plex Mono',monospace"}}>
        Admin · {new Date().toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"})}
      </div>
    </div>
  </div>
);

/* ═══════════════════════════════════════════════════════
   DASHBOARD
═══════════════════════════════════════════════════════ */
const Dashboard = ({customers,expenses,setPage}) => {
  const now=new Date();now.setHours(0,0,0,0);const td=tod();
  const act=customers.filter(c=>c.status==="active");
  const allPay=customers.flatMap(c=>(c.payments||[]).map(p=>({...p,cN:c.customerName,hp:c.hpNumber})));
  const todPay=allPay.filter(p=>p.date===td);const todAmt=todPay.reduce((s,p)=>s+Number(p.amount||0),0);
  const port=customers.reduce((s,c)=>s+Number(c.hpAmt||c.loanAmount||0),0);
  const coll=allPay.reduce((s,p)=>s+Number(p.amount||0),0);
  const over=act.filter(c=>c.nextDueDate&&new Date(c.nextDueDate)<now);
  const mo=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}`;
  const moAmt=allPay.filter(p=>p.date?.startsWith(mo)).reduce((s,p)=>s+Number(p.amount||0),0);
  const exAmt=(expenses||[]).reduce((s,e)=>s+Number(e.amount||0),0);
  const recPay=[...allPay].sort((a,b)=>(b.date||"").localeCompare(a.date||"")).slice(0,8);
  return (
    <div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:11,marginBottom:11}}>
        <SC label="Active Loans" value={act.length} sub={`${customers.length} total`} color={C.blue} icon="📑"/>
        <SC label="Portfolio" value={fmt(port)} sub="HP Amount total" color="#7C3AED" icon="💼"/>
        <SC label="Total Collected" value={fmt(coll)} sub="All time" color={C.green} icon="💰"/>
        <SC label="Overdue" value={over.length} sub="Accounts" color={C.red} icon="⚠️"/>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:11,marginBottom:13}}>
        <SC label="Today Collection" value={fmt(todAmt)} sub={`${todPay.length} receipts`} color={C.amber} icon="📅"/>
        <SC label="This Month" value={fmt(moAmt)} sub="Collection" color="#0891B2" icon="📆"/>
        <SC label="Total Expenses" value={fmt(exAmt)} sub="All time" color="#9D174D" icon="💸"/>
        <SC label="Net Revenue" value={fmt(coll-exAmt)} sub="Net" color={coll-exAmt>=0?C.green:C.red} icon="📈"/>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
        <div style={{background:C.white,borderRadius:8,border:`1px solid ${C.bdr}`,padding:"13px 14px"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:9}}>
            <span style={{fontSize:12,fontWeight:700}}>🔴 Overdue Accounts</span>
            <Bt c="View All" on={()=>setPage("rpt_due")} v="secondary" sm/>
          </div>
          {over.slice(0,7).map(c=>{const ldd=ld(c.nextDueDate);return(
            <div key={c.id} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:"1px solid #EEF2F7"}}>
              <div><p style={{margin:0,fontWeight:700,fontSize:12}}>{c.customerName}</p>
                <p style={{margin:0,fontSize:10,color:C.txMt,fontFamily:"'IBM Plex Mono',monospace"}}>{c.acNo||c.hpNumber} · {c.regNumber||"—"}</p></div>
              <div style={{textAlign:"right"}}>
                <Bdg c={`${ldd}d late`} color="red"/>
                <p style={{margin:"2px 0 0",fontSize:11,fontWeight:800,color:C.red,fontFamily:"'IBM Plex Mono',monospace"}}>{fmt(Number(c.emiAmt||c.emiAmount||0)+ldd*Number(c.latePerDay||0))}</p>
              </div>
            </div>);})}
          {!over.length&&<p style={{color:C.txMt,fontSize:12,textAlign:"center",padding:"16px 0"}}>✅ No overdue accounts</p>}
        </div>
        <div style={{background:C.white,borderRadius:8,border:`1px solid ${C.bdr}`,padding:"13px 14px"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:9}}>
            <span style={{fontSize:12,fontWeight:700}}>💳 Recent Receipts</span>
            <Bt c="View All" on={()=>setPage("rpt_collection")} v="secondary" sm/>
          </div>
          {recPay.map(p=>(
            <div key={p.id} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:"1px solid #EEF2F7"}}>
              <div><p style={{margin:0,fontWeight:700,fontSize:12}}>{p.cN}</p>
                <p style={{margin:0,fontSize:10,color:C.txMt,fontFamily:"'IBM Plex Mono',monospace"}}>{p.rcptNo} · {fmtD(p.date)} · {p.mode}</p></div>
              <span style={{fontWeight:800,color:C.green,fontSize:13,fontFamily:"'IBM Plex Mono',monospace"}}>{fmt(p.amount)}</span>
            </div>
          ))}
          {!recPay.length&&<p style={{color:C.txMt,fontSize:12,textAlign:"center",padding:"16px 0"}}>No payments yet.</p>}
        </div>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════
   HP LEDGER CREATE FORM — matches screenshots exactly
   A/c No, SMS, Next Due Date, full customer details,
   guarantor, vehicle, Receipt Details panel
═══════════════════════════════════════════════════════ */
const emptyC = () => ({
  id:"",acNo:"",acPrefix:"B",date:tod(),sms:false,nextDueDate:addM(tod(),1),
  // Customer
  customerName:"",address1:"",address2:"",nLandMark:"",age:"",maritalStatus:"",
  phoneHouse:"",phoneResi:"",phoneProff:"",mobile:"",area:"",
  // Photo
  customerPhoto:null,
  // Guarantor
  guarantorName:"",guarantorAddr1:"",guarantorAddr2:"",guarantorNLand:"",
  guarantorRship:"",guarantorAge:"",guarantorAadhaar:"",guarantorPhone:"",guarantorMob:"",
  guarantorPhoto:null,
  // Broker
  broker:"",group:"",partner:"",
  // Vehicle
  vehicleName:"",vehicleColour:"",dealerType:"Direct",vehicleValue:"",dealerAmt:"",dcCommi:"",remarks:"",
  // Finance (right panel - Due Details)
  hpAmt:"",interest1:"",interest2:"",noOfDues:"12",principle:"",interestAmt:"",dueAmt:"",
  defaultAmt:"",perDay:"",perDayPct:"",secondInsur:"",excessLoan:"",netPayable:"",payMode:"",
  // Receipt Details
  downPayment:"",advanceEmi:"",docCharge:"",handLoan:"",hlRemarks:"",refundDeposit:"",diffInterest:"",
  receiptTotal:"0",receiptMode:"",maxPendDues:"1",
  // Additional from customer entry
  regNumber:"",vehicleType:"",vehicleModel:"",engineNumber:"",chassisNumber:"",
  loanDate:tod(),loanAmount:"",emiAmount:"",emiAmt:"",installments:"12",
  financialYear:"2026-2027",latePerDay:"2",insExpiryDate:"",
  status:"active",payments:[],dues:[],
  createdAt:new Date().toISOString(),
});

const HpLedgerForm = ({cust,onSave,onClose,nextAcNo,settings}) => {
  const [f,setF] = useState(cust?{...cust}:{...emptyC(),acNo:nextAcNo});
  const [tab,setTab] = useState("due"); // due | monthly
  const s = k => e => { const v=e.target.type==="checkbox"?e.target.checked:e.target.value; setF(p=>({...p,[k]:v})); };

  // Auto-calculate receipt total
  useEffect(()=>{
    const t=Number(f.downPayment||0)+Number(f.advanceEmi||0)+Number(f.docCharge||0)+Number(f.handLoan||0)-Number(f.refundDeposit||0)+Number(f.diffInterest||0);
    setF(p=>({...p,receiptTotal:String(t)}));
  },[f.downPayment,f.advanceEmi,f.docCharge,f.handLoan,f.refundDeposit,f.diffInterest]);

  const save=()=>{
    if(!f.customerName||!f.mobile){alert("Customer Name & Mobile required.");return;}
    const merged={...f,id:f.id||gid(),hpNumber:f.acPrefix+f.acNo,
      loanAmount:f.hpAmt,emiAmount:f.emiAmt||f.dueAmt,
      updatedAt:new Date().toISOString()};
    onSave(merged);
  };

  const FRow = ({label,children,bold}) => (
    <div style={{display:"flex",alignItems:"center",marginBottom:5}}>
      <div style={{width:110,fontSize:11,fontWeight:bold?700:500,color:bold?C.tx:C.txM,flexShrink:0}}>{label}</div>
      <div style={{flex:1}}>{children}</div>
    </div>
  );

  const fieldInp = (k,ph,type="text",w) => (
    <Inp v={f[k]} on={s(k)} ph={ph} type={type} sx={w?{width:w}:{}}/>
  );

  return (
    <Mo title={cust?"Edit Customer — "+f.acPrefix+f.acNo:"New Vehicle — HP Ledger"}
      sub={f.acPrefix+f.acNo} onClose={onClose} width={1100}
      footer={<>
        <Bt c="Type" on={()=>{}} v="secondary" sm/>
        <Bt c="Cold" on={()=>{}} v="secondary" sm/>
        <span style={{fontSize:11,color:C.txMt}}>Max Pend Dues:</span>
        <Inp v={f.maxPendDues} on={s("maxPendDues")} type="number" sx={{width:50,textAlign:"center"}}/>
        <Bt c="Schedule" on={()=>{}} v="info" sm/>
        <Bt c="💾 Save" on={save} v="success"/>
      </>}>
      <div style={{display:"grid",gridTemplateColumns:"1fr 340px",gap:14}}>
        {/* LEFT PANEL */}
        <div>
          {/* Header row */}
          <div style={{display:"grid",gridTemplateColumns:"auto auto auto 1fr auto auto auto auto 1fr",
            gap:"5px 10px",alignItems:"center",marginBottom:12,background:"#EEF3F8",
            borderRadius:6,padding:"8px 12px"}}>
            <span style={{fontSize:11,fontWeight:600,color:C.txM}}>A/c No</span>
            <Inp v={f.acPrefix} on={s("acPrefix")} sx={{width:30,textAlign:"center",fontWeight:700}}/>
            <Inp v={f.acNo} on={s("acNo")} sx={{width:60,fontWeight:700,fontFamily:"'IBM Plex Mono',monospace"}}/>
            <span/>
            <span style={{fontSize:11,fontWeight:600,color:C.txM}}>Date</span>
            <Inp v={f.date} on={s("date")} type="date" sx={{width:140}}/>
            <label style={{display:"flex",alignItems:"center",gap:5,fontSize:11,cursor:"pointer"}}>
              <input type="checkbox" checked={!!f.sms} onChange={s("sms")} style={{accentColor:C.green}}/> SMS
            </label>
            <span style={{fontSize:11,fontWeight:600,color:C.txM}}>Next Due Date</span>
            <Inp v={f.nextDueDate} on={s("nextDueDate")} type="date" sx={{width:140}}/>
          </div>
          <div style={{fontSize:11,fontWeight:700,color:C.green,marginBottom:8}}>New Vehicle</div>

          {/* Customer section */}
          <div style={{display:"grid",gridTemplateColumns:"1fr 180px",gap:10,marginBottom:8}}>
            <div>
              <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:6}}>
                <div style={{background:C.rcHdr,color:"#fff",padding:"3px 10px",borderRadius:4,
                  fontSize:11,fontWeight:700,flexShrink:0}}>Name</div>
                <span style={{fontSize:10,color:C.red,fontWeight:700}}>N</span>
                <Inp v={f.customerName} on={s("customerName")} ph="Customer full name" sx={{flex:1,fontWeight:700}}/>
              </div>
              <FRow label="Address (1)"><Inp v={f.address1} on={s("address1")} ph="Address line 1"/></FRow>
              <FRow label=""><Inp v={f.address2} on={s("address2")} ph="Address line 2"/></FRow>
              <div style={{display:"grid",gridTemplateColumns:"1fr auto 1fr",gap:8,marginBottom:5}}>
                <FRow label="N.Land Mark"><Inp v={f.nLandMark} on={s("nLandMark")} ph="Landmark"/></FRow>
                <span/>
                <FRow label="Age"><Inp v={f.age} on={s("age")} ph="Age" type="number" sx={{width:60}}/></FRow>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:5}}>
                <FRow label="Marital Status"><Sel v={f.maritalStatus} on={s("maritalStatus")} opts={["",..."Single Married Widowed Divorced".split(" ")]}/></FRow>
                <div style={{display:"flex",gap:8}}>
                  {["House","Resi","Proff"].map(t=>(
                    <label key={t} style={{display:"flex",alignItems:"center",gap:4,fontSize:11,cursor:"pointer"}}>
                      <input type="radio" name="phoneType" value={t} checked={f.phoneType===t} onChange={e=>setF(p=>({...p,phoneType:t}))} style={{accentColor:C.green}}/>{t}
                    </label>
                  ))}
                </div>
              </div>
              <FRow label="Phone Off"><Inp v={f.phoneHouse} on={s("phoneHouse")} ph="Office phone"/></FRow>
              <FRow label="Mobile"><Inp v={f.mobile} on={s("mobile")} ph="10-digit mobile" sx={{fontFamily:"'IBM Plex Mono',monospace"}}/></FRow>
              <FRow label="Area"><Inp v={f.area} on={s("area")} ph="Area"/></FRow>
            </div>
            {/* Customer photo */}
            <div>
              <div style={{height:130,background:"#D4E8D8",border:`1.5px dashed ${C.rcBdr}`,borderRadius:6,
                display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",marginBottom:6}}>
                <span style={{fontSize:28,opacity:.3}}>📷</span>
                <span style={{fontSize:10,color:"rgba(0,0,0,.35)"}}>Photo</span>
              </div>
              <div style={{display:"flex",gap:6}}>
                <Bt c="Insert" on={()=>{}} v="secondary" sm sx={{flex:1}}/>
                <Bt c="Clear" on={()=>setF(p=>({...p,customerPhoto:null}))} v="secondary" sm sx={{flex:1}}/>
              </div>
            </div>
          </div>

          <HR/>
          {/* Guarantor section */}
          <div style={{display:"grid",gridTemplateColumns:"1fr 180px",gap:10,marginBottom:8}}>
            <div>
              <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:6}}>
                <div style={{background:C.rcHdr,color:"#fff",padding:"3px 10px",borderRadius:4,fontSize:11,fontWeight:700,flexShrink:0}}>Guarantor</div>
                <span style={{fontSize:10,color:C.red,fontWeight:700}}>N</span>
                <Inp v={f.guarantorName} on={s("guarantorName")} ph="Guarantor name" sx={{flex:1,fontWeight:700}}/>
              </div>
              <FRow label="Address (1)"><Inp v={f.guarantorAddr1} on={s("guarantorAddr1")} ph="Guarantor address 1"/></FRow>
              <FRow label=""><Inp v={f.guarantorAddr2} on={s("guarantorAddr2")} ph="Address line 2"/></FRow>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:5,alignItems:"end"}}>
                <Fd label="N.Land Mark"><Inp v={f.guarantorNLand} on={s("guarantorNLand")} ph="Landmark"/></Fd>
                <Fd label="R.Ship"><Sel v={f.guarantorRship} on={s("guarantorRship")} opts={["",..."Father Husband Brother Friend Other".split(" ")]}/></Fd>
                <Fd label="Age"><Inp v={f.guarantorAge} on={s("guarantorAge")} type="number" ph="Age"/></Fd>
              </div>
              <FRow label="Aadhaar No"><Inp v={f.guarantorAadhaar} on={s("guarantorAadhaar")} ph="12-digit Aadhaar" sx={{fontFamily:"'IBM Plex Mono',monospace"}}/></FRow>
              <FRow label="Phone"><Inp v={f.guarantorPhone} on={s("guarantorPhone")} ph="Phone"/></FRow>
              <FRow label="Mob"><Inp v={f.guarantorMob} on={s("guarantorMob")} ph="Mobile" sx={{fontFamily:"'IBM Plex Mono',monospace"}}/></FRow>
            </div>
            {/* Guarantor photo */}
            <div>
              <div style={{height:130,background:"#D4E8D8",border:`1.5px dashed ${C.rcBdr}`,borderRadius:6,
                display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",marginBottom:6}}>
                <span style={{fontSize:28,opacity:.3}}>📷</span>
                <span style={{fontSize:10,color:"rgba(0,0,0,.35)"}}>Photo</span>
              </div>
              <div style={{display:"flex",gap:6}}>
                <Bt c="Insert" on={()=>{}} v="secondary" sm sx={{flex:1}}/>
                <Bt c="Clear" on={()=>setF(p=>({...p,guarantorPhoto:null}))} v="secondary" sm sx={{flex:1}}/>
              </div>
            </div>
          </div>

          <HR/>
          {/* Broker / Vehicle section */}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"7px 12px",marginBottom:7}}>
            <FRow label="Broker"><Inp v={f.broker} on={s("broker")} ph="Broker name"/></FRow>
            <FRow label="Group"><Inp v={f.group} on={s("group")} ph="Group"/></FRow>
            <FRow label="Partner"><Inp v={f.partner} on={s("partner")} ph="Partner"/></FRow>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"7px 12px",marginBottom:7}}>
            <FRow label="Vehicle"><Inp v={f.vehicleName} on={s("vehicleName")} ph="Vehicle name/model"/></FRow>
            <FRow label="Colour"><Inp v={f.vehicleColour} on={s("vehicleColour")} ph="Colour"/></FRow>
          </div>
          {/* Direct/Dealer */}
          <div style={{display:"flex",gap:10,alignItems:"center",marginBottom:7,background:"#EEF3F8",borderRadius:5,padding:"7px 10px"}}>
            <div style={{background:C.rcHdr,color:"#fff",padding:"3px 10px",borderRadius:4,fontSize:11,fontWeight:700}}>Direct / Dealer</div>
            {["Direct","Dealer"].map(t=>(
              <label key={t} style={{display:"flex",alignItems:"center",gap:4,fontSize:11,cursor:"pointer"}}>
                <input type="radio" name="dealerType" value={t} checked={f.dealerType===t} onChange={()=>setF(p=>({...p,dealerType:t}))} style={{accentColor:C.green}}/>{t}
              </label>
            ))}
            <label style={{display:"flex",alignItems:"center",gap:4,fontSize:11,cursor:"pointer",marginLeft:8}}>
              <input type="checkbox" checked={!!f.allDealers} onChange={s("allDealers")} style={{accentColor:C.green}}/> All
            </label>
            <Fd label="Vehicle Value" sx={{flex:1}}><Inp v={f.vehicleValue} on={s("vehicleValue")} type="number" ph="0"/></Fd>
            <Fd label="Dealer Amt" sx={{flex:1}}><Inp v={f.dealerAmt} on={s("dealerAmt")} type="number" ph="0"/></Fd>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"7px 12px"}}>
            <FRow label="DC / Commi"><Inp v={f.dcCommi} on={s("dcCommi")} type="number" ph="0"/></FRow>
            <FRow label="Remarks"><Inp v={f.remarks} on={s("remarks")} ph="Remarks"/></FRow>
          </div>
        </div>

        {/* RIGHT PANEL — Due Details + Receipt Details */}
        <div>
          {/* Tab header */}
          <div style={{display:"flex",marginBottom:0}}>
            {["due","monthly"].map(t=>(
              <button key={t} onClick={()=>setTab(t)}
                style={{flex:1,padding:"6px",border:"none",cursor:"pointer",fontSize:11,fontWeight:700,
                  background:tab===t?C.rcHdr:"#D0DCE8",color:tab===t?"#fff":C.txM,
                  borderRadius:t==="due"?"6px 0 0 0":"0 6px 0 0"}}>
                {t==="due"?"Due Details":"Monthly"}
              </button>
            ))}
          </div>
          <div style={{background:C.rcBody,border:`1.5px solid ${C.rcBdr}`,borderTop:"none",borderRadius:"0 0 6px 6px",padding:"12px 14px"}}>
            {[
              ["HP Amt","hpAmt","number"],["Interest","interest1","number"],
              ["No of Dues","noOfDues","number"],["Principle","principle","number"],
              ["Interest","interestAmt","number"],["Due Amt","emiAmt","number"],
            ].map(([label,key,type])=>(
              <div key={key} style={{display:"flex",alignItems:"center",marginBottom:5}}>
                <span style={{fontSize:11,fontWeight:label==="Net Payable"?800:500,color:C.tx,width:90,flexShrink:0}}>{label}</span>
                <Inp v={f[key]} on={s(key)} type={type} sx={{flex:1,fontFamily:"'IBM Plex Mono',monospace",textAlign:"right"}}/>
              </div>
            ))}
            {/* Default row with Per Day */}
            <div style={{display:"flex",alignItems:"center",gap:5,marginBottom:5}}>
              <span style={{fontSize:11,fontWeight:500,color:C.tx,width:90,flexShrink:0}}>Default</span>
              <Inp v={f.defaultAmt} on={s("defaultAmt")} type="number" sx={{flex:1,textAlign:"right",fontFamily:"'IBM Plex Mono',monospace"}}/>
              <span style={{fontSize:11,whiteSpace:"nowrap"}}>Per day =</span>
              <Inp v={f.perDay} on={s("perDay")} type="number" sx={{width:55,textAlign:"right",fontFamily:"'IBM Plex Mono',monospace"}}/>
              <Inp v={f.perDayPct} on={s("perDayPct")} type="number" sx={{width:40,textAlign:"right"}}/>
              <span style={{fontSize:11}}>%</span>
            </div>
            {[["2nd Insur","secondInsur"],["Excess Loan","excessLoan"]].map(([label,key])=>(
              <div key={key} style={{display:"flex",alignItems:"center",marginBottom:5}}>
                <span style={{fontSize:11,width:90,flexShrink:0,color:C.txM}}>{label}</span>
                <Inp v={f[key]} on={s(key)} type="number" sx={{flex:1,textAlign:"right",fontFamily:"'IBM Plex Mono',monospace"}}/>
              </div>
            ))}
            <div style={{display:"flex",alignItems:"center",marginBottom:5}}>
              <span style={{fontSize:12,fontWeight:800,color:C.tx,width:90,flexShrink:0}}>Net Payable</span>
              <Inp v={f.netPayable} on={s("netPayable")} type="number" sx={{flex:1,textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",fontWeight:700,fontSize:13}}/>
            </div>
            <div style={{display:"flex",alignItems:"center",marginBottom:5}}>
              <span style={{fontSize:11,color:C.txM,width:90,flexShrink:0}}>Pay Mode</span>
              <Sel v={f.payMode} on={s("payMode")} opts={["",..."Cash UPI Cheque Bank".split(" ")]} sx={{flex:1}}/>
            </div>
          </div>

          {/* Receipt Details panel */}
          <div style={{marginTop:10}}>
            <div style={{background:C.rcHdr,color:"#fff",padding:"5px 12px",borderRadius:"5px 5px 0 0",
              fontSize:11,fontWeight:700,textAlign:"center"}}>Receipt Details</div>
            <div style={{background:C.rcBody,border:`1.5px solid ${C.rcBdr}`,borderTop:"none",borderRadius:"0 0 6px 6px",padding:"10px 14px"}}>
              {[
                ["Down Payment","downPayment",false],["Advance EMI","advanceEmi",false],
                ["Doc charge","docCharge",false],["Hand Loan","handLoan",false],
                ["HL Remarks","hlRemarks",false,true],["Refund Deposit","refundDeposit",true],
                ["Diff. Interest","diffInterest",false],
              ].map(([label,key,gray,text])=>(
                <div key={key} style={{display:"flex",alignItems:"center",marginBottom:4}}>
                  <span style={{fontSize:11,width:100,flexShrink:0,color:gray?"#9AAAB8":C.txM}}>{label}</span>
                  <Inp v={f[key]} on={s(key)} type={text?"text":"number"} ro={gray}
                    sx={{flex:1,textAlign:text?"left":"right",fontFamily:text?"inherit":"'IBM Plex Mono',monospace"}}/>
                </div>
              ))}
              <div style={{display:"flex",alignItems:"center",marginBottom:4,borderTop:`1px solid ${C.rcBdr}`,paddingTop:6,marginTop:4}}>
                <span style={{fontSize:13,fontWeight:800,width:100,flexShrink:0}}>Total</span>
                <Inp v={f.receiptTotal} on={s("receiptTotal")} type="number" ro
                  sx={{flex:1,textAlign:"right",fontWeight:800,fontSize:13,fontFamily:"'IBM Plex Mono',monospace"}}/>
              </div>
              <div style={{display:"flex",alignItems:"center"}}>
                <span style={{fontSize:11,color:C.txM,width:100,flexShrink:0}}>Receipt Mode</span>
                <Sel v={f.receiptMode} on={s("receiptMode")} opts={["",..."Cash UPI Cheque".split(" ")]} sx={{flex:1}}/>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Mo>
  );
};

/* ═══════════════════════════════════════════════════════
   HP LEDGER LIST with action toolbar
═══════════════════════════════════════════════════════ */
const HpLedger = ({customers,onAdd,onEdit,onDel,onReceipt,onSettle,onHistory,onDues,settings}) => {
  const [q,setQ]=useState(""),[fy,setFy]=useState("all"),[st,setSt]=useState("all");
  const rows=useMemo(()=>customers.filter(c=>{
    const sq=q.toLowerCase();
    return(!sq||[c.customerName,c.acNo,c.hpNumber,c.loanNumber,c.mobile,c.regNumber,c.vehicleName,c.vehicleModel,c.guarantorName,c.area].some(v=>v?.toLowerCase().includes(sq)))
      &&(fy==="all"||c.financialYear===fy)&&(st==="all"||c.status===st);
  }),[customers,q,fy,st]);
  const nextAcNo=useMemo(()=>{const nums=customers.map(c=>parseInt((c.acNo||c.hpNumber||"").replace(/\D/g,""))||0);return String((nums.length?Math.max(...nums):0)+1);},[customers]);
  return (
    <div>
      {/* Filter bar */}
      <div style={{background:C.white,borderRadius:7,border:`1px solid ${C.bdr}`,padding:"10px 13px",marginBottom:11}}>
        <div style={{display:"flex",gap:10,flexWrap:"wrap",alignItems:"center"}}>
          <Inp v={q} on={e=>setQ(e.target.value)} ph="🔍  A/c No, Name, Mobile, Reg No, Vehicle..." sx={{width:340}}/>
          <Sel v={fy} on={e=>setFy(e.target.value)} opts={[{value:"all",label:"All Years"},...FY.map(y=>({value:y,label:y}))]} sx={{width:130}}/>
          <Sel v={st} on={e=>setSt(e.target.value)} opts={[{value:"all",label:"All Status"},{value:"active",label:"Active"},{value:"closed",label:"Closed"},{value:"defaulted",label:"Defaulted"},{value:"seized",label:"Seized"}]} sx={{width:120}}/>
          <span style={{fontSize:11,color:C.txMt,marginLeft:"auto"}}>{rows.length}/{customers.length}</span>
          <Bt c="+ New (F7)" on={()=>onAdd(nextAcNo)}/>
        </div>
      </div>
      <TW>
        <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
          <thead><tr>
            {[["A/c No"],["Customer"],["Mobile"],["Reg No / Vehicle"],["HP Amt","r"],["EMI","r"],["Due Date"],["Late","ct"],["Status","ct"],["Actions"]].map(([h,a])=>(
              <TH key={h} c={h} r={a==="r"} ct={a==="ct"}/>
            ))}
          </tr></thead>
          <tbody>
            {!rows.length&&<tr><td colSpan={10} style={{textAlign:"center",padding:36,color:C.txMt}}>No records found.</td></tr>}
            {rows.map((c,i)=>{
              const ldd=ld(c.nextDueDate);
              return <tr key={c.id} className="tr" style={{background:i%2?C.str:C.white}}>
                <TD c={<span style={{fontWeight:800,color:C.amber,fontFamily:"'IBM Plex Mono',monospace"}}>{c.acNo||c.hpNumber}</span>}/>
                <TD c={<><p style={{margin:0,fontWeight:700}}>{c.customerName}</p><p style={{margin:0,fontSize:10,color:C.txMt}}>{c.area}</p></>}/>
                <TD c={c.mobile} mn/>
                <TD c={<><p style={{margin:0,fontWeight:600}}>{c.regNumber||"—"}</p><p style={{margin:0,fontSize:10,color:C.txMt}}>{c.vehicleName||c.vehicleModel}</p></>}/>
                <TD c={fmtN(c.hpAmt||c.loanAmount)} r bold mn/>
                <TD c={fmtN(c.emiAmt||c.emiAmount)} r mn/>
                <TD c={<span style={{color:ldd>0?C.red:C.tx,fontSize:11}}>{fmtD(c.nextDueDate)}</span>}/>
                <TD c={ldd>0?<Bdg c={`${ldd}d`} color="red"/>:<Bdg c="OK" color="green"/>} ct/>
                <TD c={<Bdg c={c.status} color={c.status==="active"?"green":c.status==="closed"?"":"red"}/>} ct/>
                <TD c={<div style={{display:"flex",gap:3}}>
                  <Bt c="Rcpt F5" on={()=>onReceipt(c)} v="primary" sm title="HP Receipt (F5)"/>
                  <Bt c="Dues" on={()=>onDues(c)} v="info" sm/>
                  <Bt c="Stl F6" on={()=>onSettle(c)} v="purple" sm title="Settlement (F6)"/>
                  <Bt c="✏ F4" on={()=>onEdit(c)} v="secondary" sm title="Alter (F4)"/>
                  <Bt c="Hist F8" on={()=>onHistory(c)} v="secondary" sm title="HP Party History (F8)"/>
                  <Bt c="🗑" on={()=>{if(window.confirm("Delete?"))onDel(c.id);}} v="danger" sm/>
                </div>}/>
              </tr>;
            })}
          </tbody>
        </table>
      </TW>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════
   CUSTOMER SEARCH — matches Image 4 exactly
   Toolbar: New F7, Alter F4, Receipt F5, Settlement F6,
   Reloan Ctrl+F11, Documents Ctrl+F12, HL Pymt F11,
   RTO F12, Voucher F9, Summary, History F8
═══════════════════════════════════════════════════════ */
const CustomerSearch = ({customers,onNew,onEdit,onReceipt,onSettle,onReloan,onHistory,setPage,settings}) => {
  const [name,setName]=useState(""),[regNo,setRegNo]=useState(""),[chaNo,setChaNo]=useState("");
  const [model,setModel]=useState(""),[area,setArea]=useState(""),[mobNo,setMobNo]=useState("");
  const [broker,setBroker]=useState(""),[guarantor,setGuarantor]=useState("");
  const [loanDtFr,setLdFr]=useState(""),[loanDtTo,setLdTo]=useState("");
  const [loanAmt,setLoanAmt]=useState("");
  const [chkClosed,setChkClosed]=useState(true),[chkHp,setChkHp]=useState(true);
  const [chkLoan,setChkLoan]=useState(true),[chkDeposit,setChkDeposit]=useState(true);
  const [results,setResults]=useState([]);const [searched,setSearched]=useState(false);

  const doSearch=()=>{
    let r=customers;
    if(name) r=r.filter(c=>c.customerName?.toLowerCase().includes(name.toLowerCase()));
    if(regNo) r=r.filter(c=>c.regNumber?.toLowerCase().includes(regNo.toLowerCase()));
    if(chaNo) r=r.filter(c=>c.chassisNumber?.toLowerCase().includes(chaNo.toLowerCase()));
    if(model) r=r.filter(c=>(c.vehicleName||c.vehicleModel||"").toLowerCase().includes(model.toLowerCase()));
    if(area) r=r.filter(c=>c.area?.toLowerCase().includes(area.toLowerCase()));
    if(mobNo) r=r.filter(c=>c.mobile?.includes(mobNo)||c.guarantorMob?.includes(mobNo));
    if(broker) r=r.filter(c=>c.broker?.toLowerCase().includes(broker.toLowerCase()));
    if(guarantor) r=r.filter(c=>c.guarantorName?.toLowerCase().includes(guarantor.toLowerCase()));
    if(loanAmt) r=r.filter(c=>Number(c.hpAmt||c.loanAmount||0)>=Number(loanAmt));
    if(!chkClosed) r=r.filter(c=>c.status!=="closed");
    setResults(r);setSearched(true);
  };
  const doNew=()=>{setName("");setRegNo("");setChaNo("");setModel("");setArea("");setMobNo("");setBroker("");setGuarantor("");setLdFr("");setLdTo("");setLoanAmt("");setResults([]);setSearched(false);};

  const ACTIONS=[
    {label:"New",sc:"F7",on:()=>onNew(),color:C.green},
    {label:"Alter",sc:"F4",on:()=>{if(results.length===1)onEdit(results[0]);}},
    {label:"Receipt",sc:"F5",on:()=>{if(results.length===1)onReceipt(results[0]);}},
    {label:"Settlement",sc:"F6",on:()=>{if(results.length===1)onSettle(results[0]);}},
    {label:"Reloan",sc:"Ctrl+F11",on:()=>{},},
    {label:"Documents",sc:"",on:()=>setPage("documents")},
    {label:"HL Pymt",sc:"F11",on:()=>setPage("hl_payment")},
    {label:"RTO",sc:"F12",on:()=>{}},
    {label:"Voucher",sc:"F9",on:()=>setPage("voucher")},
    {label:"Summary",sc:"",on:()=>{}},
    {label:"History",sc:"F8",on:()=>{if(results.length===1)onHistory(results[0]);}},
  ];

  return (
    <div>
      {/* Action toolbar — matching screenshot */}
      <div style={{background:C.rcBg,border:`2px solid ${C.rcBdr}`,borderRadius:"7px 7px 0 0",
        padding:"8px 12px",display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
        <span style={{fontSize:12,fontWeight:700,color:C.tx,marginRight:4}}>CUSTOMER SEARCH</span>
        {ACTIONS.map(a=>(
          <button key={a.label} onClick={a.on}
            style={{padding:"4px 10px",border:`1px solid ${C.rcBdr}`,borderRadius:4,cursor:"pointer",
              fontSize:11,fontWeight:700,background:a.color||"#E8F5EE",color:a.color?"#fff":C.tx,
              fontFamily:"inherit",whiteSpace:"nowrap"}}>
            {a.label} {a.sc&&<span style={{fontWeight:400,fontSize:10,opacity:.7}}>{a.sc}</span>}
          </button>
        ))}
      </div>

      {/* Search fields */}
      <div style={{background:C.stlBg,border:`2px solid ${C.rcBdr}`,borderTop:"none",padding:"12px 14px",
        display:"grid",gridTemplateColumns:"200px 1fr 200px 1fr auto",gap:"8px 14px",alignItems:"start"}}>
        {/* Company banner */}
        <div style={{background:"rgba(255,255,255,.15)",borderRadius:5,padding:"8px 10px",gridRow:"span 3",
          display:"flex",alignItems:"center",justifyContent:"center",textAlign:"center",minHeight:80}}>
          <div>
            <p style={{margin:0,fontSize:11,fontWeight:700,color:C.tx}}>{settings?.company?.name||APP}</p>
            <p style={{margin:"4px 0 0",fontSize:9,color:C.txM}}>{settings?.company?.fy}</p>
          </div>
        </div>
        {/* Search fields col 2 */}
        <div style={{display:"grid",gridTemplateColumns:"60px 1fr",gap:"4px 8px",alignItems:"center"}}>
          {[["Name",name,setName],["Reg. No",regNo,setRegNo],["Cha. No",chaNo,setChaNo],["Model",model,setModel],["Area",area,setArea],["Mob No",mobNo,setMobNo]].map(([l,v,fn])=>(
            <><span key={l+"l"} style={{fontSize:11,fontWeight:600,color:C.tx,textDecoration:"underline"}}>{l}</span>
            <Inp key={l} v={v} on={e=>fn(e.target.value)} ph=""/></>
          ))}
        </div>
        {/* Col 3 */}
        <div/>
        {/* Col 4 - right search fields */}
        <div style={{display:"grid",gridTemplateColumns:"80px 1fr",gap:"4px 8px",alignItems:"center"}}>
          {[["Broker",broker,setBroker],["Guarantor",guarantor,setGuarantor]].map(([l,v,fn])=>(
            <><span key={l+"l"} style={{fontSize:11,fontWeight:600,color:C.tx,textDecoration:"underline"}}>{l}</span>
            <Inp key={l} v={v} on={e=>fn(e.target.value)} ph=""/></>
          ))}
          <span style={{fontSize:11,fontWeight:600,color:C.tx,textDecoration:"underline"}}>Loan Dt Fr</span>
          <Inp v={loanDtFr} on={e=>setLdFr(e.target.value)} type="date"/>
          <span style={{fontSize:11,fontWeight:600,color:C.tx,textDecoration:"underline"}}>To</span>
          <Inp v={loanDtTo} on={e=>setLdTo(e.target.value)} type="date"/>
          <span style={{fontSize:11,fontWeight:600,color:C.tx,textDecoration:"underline"}}>Loan Amt</span>
          <Inp v={loanAmt} on={e=>setLoanAmt(e.target.value)} type="number" ph="Min amount"/>
        </div>
        {/* Col 5 - buttons + checkboxes */}
        <div style={{display:"flex",flexDirection:"column",gap:6}}>
          <div style={{display:"flex",gap:6}}>
            {[["Closed",chkClosed,setChkClosed],["Hp",chkHp,setChkHp],["Loan",chkLoan,setChkLoan],["Deposit",chkDeposit,setChkDeposit]].map(([l,v,fn])=>(
              <label key={l} style={{display:"flex",alignItems:"center",gap:3,fontSize:11,cursor:"pointer",whiteSpace:"nowrap"}}>
                <input type="checkbox" checked={v} onChange={e=>fn(e.target.checked)} style={{accentColor:C.green}}/>{l}
              </label>
            ))}
          </div>
          <Bt c="🔍 Search Now" on={doSearch} v="success"/>
          <Bt c="New Search" on={doNew} v="secondary"/>
          <Bt c="Advanced Filter" on={()=>{}} v="outline"/>
        </div>
      </div>

      {/* Results table */}
      <div style={{borderRadius:"0 0 7px 7px",border:`2px solid ${C.rcBdr}`,borderTop:"none",overflow:"hidden"}}>
        <table style={{width:"100%",borderCollapse:"collapse",fontSize:12,background:C.white}}>
          <thead><tr style={{background:"#D0E8D8"}}>
            {["Type","Company","A/c No","Status","Party Name","Address","Reg No","Actions"].map(h=>(
              <th key={h} style={{padding:"7px 9px",fontWeight:700,fontSize:11,textAlign:"left",
                borderBottom:`1px solid ${C.rcBdr}`,color:C.tx}}>{h}</th>
            ))}
          </tr></thead>
          <tbody>
            {searched&&!results.length&&<tr><td colSpan={8} style={{textAlign:"center",padding:28,color:C.txMt}}>No results found. Refine search criteria.</td></tr>}
            {!searched&&<tr><td colSpan={8} style={{textAlign:"center",padding:28,color:C.txMt}}>Use search fields above and click "Search Now"</td></tr>}
            {results.map((c,i)=>(
              <tr key={c.id} className="tr" style={{background:i%2?"#F0F9F4":C.white}}>
                <TD c={<Bdg c="HP" color="green"/>} ct/>
                <TD c={settings?.company?.name||APP} sm/>
                <TD c={<span style={{fontWeight:800,color:C.amber,fontFamily:"'IBM Plex Mono',monospace"}}>{c.acNo||c.hpNumber}</span>}/>
                <TD c={<Bdg c={c.status} color={c.status==="active"?"green":c.status==="closed"?"":"red"}/>} ct/>
                <TD c={<span style={{fontWeight:700}}>{c.customerName}</span>}/>
                <TD c={c.address1||c.address||"—"} sm/>
                <TD c={c.regNumber||"—"} mn/>
                <TD c={<div style={{display:"flex",gap:4}}>
                  <Bt c="Receipt" on={()=>onReceipt(c)} v="primary" sm/>
                  <Bt c="Edit" on={()=>onEdit(c)} v="secondary" sm/>
                  <Bt c="History" on={()=>onHistory(c)} v="info" sm/>
                </div>}/>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════
   HP RECEIPT CREATION — matches Image 2 exactly
═══════════════════════════════════════════════════════ */
const HpReceipt = ({customers,onUpdate,settings,addLog,user,initCust}) => {
  const [hp,setHp]=useState(initCust?.acNo||initCust?.hpNumber||"");
  const [sel,setSel]=useState(initCust||null),[sRes,setSRes]=useState([]);
  const [dues,setDues]=useState(""),[def,setDef]=useState(""),
    [hl,setHl]=useState("0"),[al,setAl]=useState("0");
  const [total,setTotal]=useState(""),[mode,setMode]=useState("Cash");
  const [rcDate,setRcDate]=useState(tod()),[coll,setColl]=useState(user.name);
  const [rem,setRem]=useState(""),[visr,setVisr]=useState(""),[prom,setProm]=useState("");
  const [print,setPrint]=useState(null);

  useEffect(()=>{
    if(!hp){setSRes([]);return;}
    const q=hp.toLowerCase();
    setSRes(customers.filter(c=>[c.acNo,c.hpNumber,c.regNumber,c.customerName,c.mobile].some(v=>v?.toLowerCase().includes(q))).slice(0,8));
  },[hp,customers]);

  const pick=c=>{
    setSel(c);setHp("");setSRes([]);
    const ldd=ld(c.nextDueDate);const lc=ldd*Number(c.latePerDay||0);
    setDues(String(Number(c.emiAmt||c.emiAmount||0)));
    setDef(lc>0?String(lc):"0");setHl("0");setAl("0");
    setTotal(String(Number(c.emiAmt||c.emiAmount||0)+lc));
    setRem("");setVisr("");setProm("");
  };

  useEffect(()=>{setTotal(String(Number(dues||0)+Number(def||0)+Number(hl||0)+Number(al||0)));},
    [dues,def,hl,al]);

  const ldd=sel?ld(sel.nextDueDate):0;
  const totPaid=sel?(sel.payments||[]).reduce((s,p)=>s+Number(p.amount||0),0):0;

  const rcptNo=useMemo(()=>{
    const pre=settings?.receiptPrefix||"RCP";
    const cnt=customers.flatMap(c=>c.payments||[]).length;
    return`${pre}-${String(Number(settings?.nextRcptNo||184)+cnt).padStart(4,"0")}`;
  },[customers,settings]);

  const save=()=>{
    if(!sel){alert("Select a customer.");return;}
    if(!total||Number(total)<=0){alert("Enter valid amount.");return;}
    const rcpt={id:gid(),rcptNo,date:rcDate,amount:Number(total),
      emiAmount:Number(dues||0),defaultAmt:Number(def||0),handLoan:Number(hl||0),
      addLess:Number(al||0),mode,collector:coll,remarks:rem,
      lateDays:ldd,lateCharge:Number(def||0),createdAt:new Date().toISOString()};
    const upd={...sel,payments:[...(sel.payments||[]),rcpt],lastRcptDate:rcDate,
      colVisit:rcDate,visitResult:visr||sel.visitResult,promiseDt:prom||sel.promiseDt};
    onUpdate(upd);
    addLog({action:"PAYMENT",entity:"Customer",entityId:sel.id,details:`${rcpt.rcptNo}: ${fmt(rcpt.amount)} — ${sel.customerName}`});
    setPrint({c:upd,p:rcpt});setSel(null);setDues("");setDef("");setHl("0");setAl("0");setTotal("");
  };

  const pendDues=sel?Array.from({length:Math.max(0,Number(sel.installments||12)-(sel.payments||[]).length)},(_,i)=>({
    dueNo:(sel.payments||[]).length+i+1,
    dueDate:addM(sel.nextDueDate||sel.loanDate,i),due:Number(sel.emiAmt||sel.emiAmount||0),
  })).slice(0,7):[];

  return (
    <div>
      {/* Search */}
      <div style={{background:C.white,borderRadius:7,border:`1px solid ${C.bdr}`,padding:"10px 13px",marginBottom:11,position:"relative"}}>
        <div style={{display:"flex",gap:10,alignItems:"center"}}>
          <div style={{flex:1,position:"relative"}}>
            <Inp v={hp} on={e=>setHp(e.target.value)} ph="🔍  HP No / Reg No / Customer Name / Mobile..."/>
            {sRes.length>0&&(
              <div style={{position:"absolute",top:"100%",left:0,right:0,background:C.white,
                border:`1px solid ${C.bdr}`,borderRadius:"0 0 7px 7px",zIndex:200,
                boxShadow:"0 8px 24px rgba(0,0,0,.15)"}}>
                {sRes.map(c=>(
                  <div key={c.id} onClick={()=>pick(c)}
                    style={{padding:"8px 12px",cursor:"pointer",borderBottom:"1px solid #EEF2F7",
                      display:"flex",justifyContent:"space-between"}}
                    onMouseEnter={e=>e.currentTarget.style.background=C.hov}
                    onMouseLeave={e=>e.currentTarget.style.background=C.white}>
                    <div><p style={{margin:0,fontWeight:700,fontSize:12}}>{c.customerName}
                      <span style={{color:C.amber,fontWeight:400,marginLeft:7,fontFamily:"'IBM Plex Mono',monospace"}}>#{c.acNo||c.hpNumber}</span></p>
                      <p style={{margin:0,fontSize:10,color:C.txMt,fontFamily:"'IBM Plex Mono',monospace"}}>{c.mobile} · {c.regNumber} · {c.vehicleName||c.vehicleModel}</p></div>
                    <Bdg c={c.status} color={c.status==="active"?"green":"red"}/>
                  </div>
                ))}
              </div>
            )}
          </div>
          {sel&&<Bt c="✕ Clear" on={()=>setSel(null)} v="outline" sm/>}
        </div>
      </div>

      {sel?(
        <div style={{display:"grid",gridTemplateColumns:"1fr 280px",gap:13}}>
          {/* Receipt form — aqua green matching screenshot */}
          <div style={{background:C.rcBg,border:`2px solid ${C.rcBdr}`,borderRadius:7,padding:"13px 16px"}}>
            <div style={{background:C.rcHdr,borderRadius:5,padding:"5px 12px",marginBottom:11,
              display:"flex",justifyContent:"space-between"}}>
              <span style={{color:"#fff",fontWeight:700,fontSize:12,fontFamily:"'IBM Plex Mono',monospace"}}>HP Receipt Creation</span>
              <span style={{color:"rgba(255,255,255,.5)",fontSize:11}}>Express Finance System</span>
            </div>
            {/* Header row */}
            <div style={{display:"grid",gridTemplateColumns:"auto 1fr auto 1fr auto auto auto 1fr",
              gap:"5px 8px",alignItems:"center",marginBottom:8}}>
              <span style={{fontSize:11,fontWeight:600}}>HP No</span>
              <Inp v={sel.acNo||sel.hpNumber} ro sx={{fontWeight:800,color:C.amber,fontFamily:"'IBM Plex Mono',monospace"}}/>
              <span style={{fontSize:11,fontWeight:600}}>Reg No</span>
              <Inp v={sel.regNumber||""} ro sx={{fontFamily:"'IBM Plex Mono',monospace"}}/>
              <span style={{fontSize:11,fontWeight:600}}>Rcpt No</span>
              <Inp v={rcptNo} ro sx={{fontWeight:700,fontFamily:"'IBM Plex Mono',monospace"}}/>
              <span style={{fontSize:11,fontWeight:600}}>Date</span>
              <Inp v={rcDate} on={e=>setRcDate(e.target.value)} type="date"/>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"auto 1fr auto 1fr",gap:"5px 8px",alignItems:"center",marginBottom:9}}>
              <span style={{fontSize:11,fontWeight:600}}>Party Name</span>
              <Inp v={sel.customerName} ro sx={{fontWeight:700,gridColumn:"span 1"}}/>
              <span style={{fontSize:11,fontWeight:600}}>Cell</span>
              <Inp v={sel.mobile} ro sx={{fontFamily:"'IBM Plex Mono',monospace"}}/>
            </div>
            <HR m="8px 0"/>
            {/* Amount fields */}
            <div style={{display:"grid",gridTemplateColumns:"100px 140px 1fr",gap:"6px 10px",alignItems:"center"}}>
              <span style={{fontWeight:700,fontSize:13,color:"#0D4D2C"}}>Dues</span>
              <Inp v={dues} on={e=>setDues(e.target.value)} type="number" sx={{fontFamily:"'IBM Plex Mono',monospace"}}/>
              <span style={{fontSize:10,color:"rgba(0,0,0,.4)"}}>Current EMI</span>
              <span style={{fontWeight:700,fontSize:13,color:"#0D4D2C"}}>Default</span>
              <Inp v={def} on={e=>setDef(e.target.value)} type="number"
                sx={{fontFamily:"'IBM Plex Mono',monospace",borderColor:ldd>0?C.red:C.bdr,color:ldd>0?C.red:C.tx}}/>
              <span style={{fontSize:10,color:C.red}}>prin: 0.00 int: {fmtN(def)}</span>
              <span style={{fontWeight:700,fontSize:13,color:"#0D4D2C"}}>Hand Loan</span>
              <Inp v={hl} on={e=>setHl(e.target.value)} type="number" sx={{fontFamily:"'IBM Plex Mono',monospace"}}/>
              <span style={{fontSize:10,color:"rgba(0,0,0,.4)"}}>Additional loan</span>
              <span style={{fontWeight:700,fontSize:13,color:"#0D4D2C"}}>Add/Less</span>
              <Inp v={al} on={e=>setAl(e.target.value)} type="number" sx={{fontFamily:"'IBM Plex Mono',monospace"}}/>
              <span style={{fontSize:10,color:"rgba(0,0,0,.4)"}}>+ve add, −ve deduct</span>
              <span style={{fontWeight:800,fontSize:14}}>Total</span>
              <Inp v={total} on={e=>setTotal(e.target.value)} type="number"
                sx={{fontWeight:800,fontSize:14,borderColor:C.amber,color:C.green,fontFamily:"'IBM Plex Mono',monospace"}}/>
              <div><Lb c="Pay Mode"/><Sel v={mode} on={e=>setMode(e.target.value)} opts={PAY_MODES}/></div>
            </div>
            <HR m="8px 0"/>
            {/* Due Details Table — matching screenshots */}
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
              <span style={{fontSize:10,fontWeight:700,color:C.txM,padding:"3px 8px",background:"rgba(0,0,0,.08)",borderRadius:3}}>Due Details</span>
              <span style={{fontSize:10,fontWeight:700,color:C.txM,padding:"3px 8px",background:"rgba(0,0,0,.08)",borderRadius:3}}>Def Details</span>
            </div>
            <div style={{overflowX:"auto",border:`1px solid ${C.rcBdr}`,borderRadius:4}}>
              <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}>
                <thead><tr style={{background:"rgba(46,122,80,.2)"}}>
                  {["Due No","Due Date","Due","Rcvd","Def Days","Def","Prv Bal","Rcvd"].map((h,i)=>(
                    <th key={i} style={{padding:"5px 7px",fontWeight:700,fontSize:10,textAlign:i>=2?"right":"left",
                      borderBottom:`1px solid ${C.rcBdr}`,color:"#0D4D2C",
                      borderRight:i===3?`1px solid ${C.rcBdr}`:"none"}}>{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {pendDues.map((due,i)=>{
                    const past=due.dueDate&&new Date(due.dueDate)<new Date();
                    return <tr key={due.dueNo} style={{background:i%2?"rgba(255,255,255,.5)":"rgba(255,255,255,.25)"}}>
                      <td style={{padding:"5px 7px",fontWeight:700,fontFamily:"'IBM Plex Mono',monospace"}}>{due.dueNo}</td>
                      <td style={{padding:"5px 7px",color:past?C.red:"#0D4D2C",fontFamily:"'IBM Plex Mono',monospace"}}>{fmtD(due.dueDate)}</td>
                      <td style={{padding:"5px 7px",textAlign:"right",fontWeight:700,fontFamily:"'IBM Plex Mono',monospace"}}>{fmtN(due.due)}</td>
                      <td style={{padding:"5px 7px",textAlign:"right",borderRight:`1px solid ${C.rcBdr}`,fontFamily:"'IBM Plex Mono',monospace"}}>{i===0&&ldd>0?<span style={{color:C.green}}>{fmtN(def)}</span>:"—"}</td>
                      <td style={{padding:"5px 7px",textAlign:"right",color:C.red,fontFamily:"'IBM Plex Mono',monospace"}}>{i===0&&ldd>0?ldd:"—"}</td>
                      <td style={{padding:"5px 7px",textAlign:"right",color:C.red,fontFamily:"'IBM Plex Mono',monospace"}}>{i===0&&ldd>0?fmtN(def):"—"}</td>
                      <td style={{padding:"5px 7px",textAlign:"right",fontFamily:"'IBM Plex Mono',monospace"}}>—</td>
                      <td style={{padding:"5px 7px",textAlign:"right",fontFamily:"'IBM Plex Mono',monospace"}}>{i===0&&ldd>0?<span style={{color:C.green}}>{fmtN(def)}</span>:"—"}</td>
                    </tr>;
                  })}
                  {!pendDues.length&&<tr><td colSpan={8} style={{textAlign:"center",padding:12,color:"rgba(0,0,0,.4)"}}>All dues cleared ✅</td></tr>}
                </tbody>
              </table>
            </div>
            {/* Remarks + buttons row */}
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"7px 10px",marginTop:9}}>
              <Fd label="Collector"><Inp v={coll} on={e=>setColl(e.target.value)}/></Fd>
              <Fd label="Visit Result"><Inp v={visr} on={e=>setVisr(e.target.value)}/></Fd>
              <Fd label="Promise Date"><Inp v={prom} on={e=>setProm(e.target.value)} type="date"/></Fd>
              <Fd label="Remarks" span="3"><Inp v={rem} on={e=>setRem(e.target.value)} ph="Remarks"/></Fd>
            </div>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:11}}>
              <div style={{display:"flex",gap:5}}>
                {[["Tot. Dues",sel.installments||"—"],["Paid Dues",(sel.payments||[]).length],
                  ["Pend Dues",Math.max(0,Number(sel.installments||0)-(sel.payments||[]).length)]].map(([l,v])=>(
                  <div key={l} style={{background:"rgba(255,255,255,.65)",borderRadius:4,padding:"4px 10px",textAlign:"center",minWidth:58}}>
                    <p style={{margin:0,fontSize:9,color:"rgba(0,0,0,.5)"}}>{l}</p>
                    <p style={{margin:"2px 0 0",fontSize:14,fontWeight:800,fontFamily:"'IBM Plex Mono',monospace"}}>{v}</p>
                  </div>
                ))}
              </div>
              <div style={{display:"flex",gap:7}}>
                <Bt c="HP Rem Ctrl+X" on={()=>setSel(null)} v="outline" sm/>
                <Bt c="Cold" on={()=>{}} v="secondary" sm/>
                <Bt c="💾 Save" on={save} v="success" sx={{padding:"6px 22px"}}/>
              </div>
            </div>
          </div>

          {/* Right info panel */}
          <div>
            <div style={{background:C.white,border:`1px solid ${C.bdr}`,borderRadius:7,padding:"12px 13px",marginBottom:11}}>
              <div style={{width:"100%",height:85,background:"#D8EFE0",border:`1px dashed ${C.rcBdr}`,
                borderRadius:5,display:"flex",flexDirection:"column",alignItems:"center",
                justifyContent:"center",marginBottom:10}}>
                <span style={{fontSize:24,opacity:.3}}>📷</span>
                <span style={{fontSize:10,color:"rgba(0,0,0,.3)"}}>Photo</span>
              </div>
              <p style={{fontWeight:700,fontSize:12,margin:"0 0 7px"}}>📋 Loan Info</p>
              {[["Loan Amt",fmt(sel.hpAmt||sel.loanAmount),true],["Loan Dt",fmtD(sel.loanDate||sel.date)],
                ["Last Rcpt Dt",fmtD(sel.lastRcptDate),false,!sel.lastRcptDate],
                ["Ins Expiry Dt",fmtD(sel.insExpiryDate),false,sel.insExpiryDate&&new Date(sel.insExpiryDate)<new Date()],
                ["Coln Visit",sel.colVisit?fmtD(sel.colVisit):"—"],
                ["Visit Result",sel.visitResult||"—"],["Promise Dt",fmtD(sel.promiseDt)]].map(([l,v,mn,red])=>(
                <div key={l} style={{display:"flex",justifyContent:"space-between",padding:"3px 0",fontSize:11,borderBottom:"1px solid #EEF2F7"}}>
                  <span style={{color:C.txMt}}>{l}</span>
                  <span style={{fontWeight:700,color:red?C.red:C.tx,fontFamily:mn?"'IBM Plex Mono',monospace":"inherit"}}>{v}</span>
                </div>
              ))}
            </div>
            <div style={{background:C.white,border:`1px solid ${C.bdr}`,borderRadius:7,padding:"12px 13px",marginBottom:11}}>
              <p style={{fontWeight:700,fontSize:12,margin:"0 0 8px"}}>📊 Account</p>
              {[["Loan Amount",fmt(sel.hpAmt||sel.loanAmount),C.blue],
                ["Total Paid",fmt(totPaid),C.green],
                ["Current Due",fmt(Number(sel.emiAmt||sel.emiAmount||0)+ldd*Number(sel.latePerDay||0)),ldd>0?C.red:C.amber],
                ["Late Fine",ldd>0?fmt(ldd*Number(sel.latePerDay||0)):"—",C.red]].map(([l,v,c])=>(
                <div key={l} style={{display:"flex",justifyContent:"space-between",padding:"4px 0",borderBottom:"1px solid #EEF2F7"}}>
                  <span style={{fontSize:11,color:C.txMt}}>{l}</span>
                  <span style={{fontWeight:800,fontSize:12,color:c,fontFamily:"'IBM Plex Mono',monospace"}}>{v}</span>
                </div>
              ))}
              {ldd>0&&<div style={{background:C.rLt,borderRadius:5,padding:"7px 9px",marginTop:7}}>
                <p style={{margin:0,fontSize:11,fontWeight:700,color:C.red}}>⚠ {ldd} days overdue</p>
                <p style={{margin:"2px 0 0",fontSize:11,color:C.red,fontFamily:"'IBM Plex Mono',monospace"}}>Fine: {fmt(ldd*Number(sel.latePerDay||0))}</p>
              </div>}
            </div>
            <div style={{background:C.white,border:`1px solid ${C.bdr}`,borderRadius:7,padding:"12px 13px"}}>
              <p style={{fontWeight:700,fontSize:12,margin:"0 0 7px"}}>🧾 Recent Receipts</p>
              {(sel.payments||[]).slice(-5).reverse().map(p=>(
                <div key={p.id} style={{display:"flex",justifyContent:"space-between",padding:"4px 0",borderBottom:"1px solid #EEF2F7",fontSize:11}}>
                  <span style={{color:C.txMt,fontFamily:"'IBM Plex Mono',monospace"}}>{p.rcptNo} {fmtD(p.date)}</span>
                  <span style={{fontWeight:700,color:C.green,fontFamily:"'IBM Plex Mono',monospace"}}>{fmt(p.amount)}</span>
                </div>
              ))}
              {!(sel.payments||[]).length&&<p style={{fontSize:11,color:C.txMt}}>No receipts yet.</p>}
            </div>
          </div>
        </div>
      ):(
        <div style={{textAlign:"center",padding:"60px 0",background:C.white,borderRadius:7,border:`2px dashed ${C.bdr}`}}>
          <p style={{fontSize:36,marginBottom:11}}>🔍</p>
          <p style={{fontSize:14,color:C.txMt,fontWeight:600}}>Search customer to create HP Receipt</p>
          <p style={{fontSize:12,color:C.txMt,marginTop:6}}>HP No · Reg No · Customer Name · Mobile</p>
        </div>
      )}
      {print&&(
        <Mo title="Payment Receipt" onClose={()=>setPrint(null)} width={460}
          footer={<><Bt c="🖨️ Print" on={()=>window.print()}/><Bt c="Close" on={()=>setPrint(null)} v="outline"/></>}>
          <div style={{background:C.rcBg,border:`2px dashed ${C.rcBdr}`,borderRadius:7,padding:"18px 20px"}}>
            <div style={{textAlign:"center",marginBottom:12}}>
              <h3 style={{margin:0,fontSize:17,fontWeight:800,color:"#0D4D2C"}}>{settings?.company?.name||APP}</h3>
              <p style={{margin:"2px 0",fontSize:11,color:"rgba(0,0,0,.5)"}}>{settings?.company?.address}</p>
              <div style={{background:C.rcHdr,borderRadius:4,padding:"4px 12px",display:"inline-block",marginTop:7}}>
                <span style={{color:"#fff",fontSize:12,fontWeight:700,fontFamily:"'IBM Plex Mono',monospace"}}>RECEIPT — {print.p.rcptNo}</span>
              </div>
            </div>
            <HR/>
            {[["Customer",print.c.customerName],["A/c No",print.c.acNo||print.c.hpNumber],
              ["Reg. No",print.c.regNumber||"—"],["Vehicle",print.c.vehicleName||print.c.vehicleModel||"—"],
              ["Date",fmtD(print.p.date)],["Pay Mode",print.p.mode],["Collected By",print.p.collector],
              ["EMI Amount",fmt(print.p.emiAmount)],["Late Fine",fmt(print.p.lateCharge)],["Remarks",print.p.remarks||"—"]].map(([k,v])=>(
              <div key={k} style={{display:"flex",justifyContent:"space-between",fontSize:12,padding:"5px 0",borderBottom:"1px solid rgba(0,0,0,.1)"}}>
                <span style={{color:"rgba(0,0,0,.5)"}}>{k}</span><span style={{fontWeight:600}}>{v}</span>
              </div>
            ))}
            <div style={{display:"flex",justifyContent:"space-between",marginTop:12,padding:"10px 0",borderTop:`2px solid ${C.rcHdr}`}}>
              <span style={{fontWeight:800,fontSize:15}}>Total Received</span>
              <span style={{fontWeight:800,fontSize:20,color:C.green,fontFamily:"'IBM Plex Mono',monospace"}}>{fmt(print.p.amount)}</span>
            </div>
          </div>
        </Mo>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════
   SETTLEMENT CREATION — matches Image 3 exactly
   Normal / Due Red / Flat / Dim / Flat Monthly types
═══════════════════════════════════════════════════════ */
const Settlement = ({customers,onUpdate,addLog,initCust}) => {
  const [hp,setHp]=useState(initCust?.acNo||""),[sel,setSel]=useState(initCust||null),[sRes,setSRes]=useState([]);
  const [sType,setSType]=useState("Normal"),[dueRed,setDueRed]=useState(""),[flat,setFlat]=useState(""),[dim,setDim]=useState("");
  const [flatMonthly,setFlatMonthly]=useState(false);
  const [principle,setPrin]=useState(""),[interest,setInt]=useState(""),[defAmt,setDefAmt]=useState("");
  const [hlAmt,setHlAmt]=useState(""),[addLess,setAddLess]=useState("");
  const [mode,setMode]=useState("Cash"),[sDate,setSDate]=useState(tod());
  const [rem,setRem]=useState(""),[byVehSale,setByVeh]=useState(false),[verified,setVerified]=useState(false);
  const [done,setDone]=useState(null);

  useEffect(()=>{
    if(!hp){setSRes([]);return;}
    setSRes(customers.filter(c=>c.status==="active"&&[c.acNo,c.hpNumber,c.customerName,c.mobile].some(v=>v?.toLowerCase().includes(hp.toLowerCase()))).slice(0,6));
  },[hp,customers]);

  const pick=c=>{setSel(c);setHp("");setSRes([]);
    setPrin(String(Number(c.hpAmt||c.loanAmount||0)));
    setInt(String(Number(c.interest1||0)));
  };

  const totPaid=sel?(sel.payments||[]).reduce((s,p)=>s+Number(p.amount||0),0):0;
  const outstanding=sel?Math.max(0,Number(sel.hpAmt||sel.loanAmount||0)-totPaid):0;
  const total=Number(principle||0)+Number(interest||0)+Number(defAmt||0)+Number(hlAmt||0)+Number(addLess||0);
  const irr=sel?((Number(sel.interest1||sel.interest||18))).toFixed(2):"0.00";

  const doSettle=()=>{
    if(!sel)return;if(!window.confirm(`Settle ${sel.customerName} for ${fmt(total)}?`))return;
    const upd={...sel,status:"closed",settlementDate:sDate,settlementAmt:total,settlementType:sType};
    onUpdate(upd);addLog({action:"SETTLEMENT",entity:"Customer",entityId:sel.id,details:`${sel.customerName}: ${fmt(total)} (${sType})`});
    setDone({c:sel,total,date:sDate,type:sType});setSel(null);setHp("");setSRes([]);
  };

  return (
    <div>
      {/* Search */}
      <div style={{background:C.white,borderRadius:7,border:`1px solid ${C.bdr}`,padding:"10px 13px",marginBottom:11,position:"relative"}}>
        <div style={{position:"relative",width:400}}>
          <Inp v={hp} on={e=>setHp(e.target.value)} ph="HP No / Customer Name / Mobile..."/>
          {sRes.length>0&&(
            <div style={{position:"absolute",top:"100%",left:0,right:0,background:C.white,
              border:`1px solid ${C.bdr}`,borderRadius:"0 0 7px 7px",zIndex:100,boxShadow:"0 6px 20px rgba(0,0,0,.12)"}}>
              {sRes.map(c=>(
                <div key={c.id} onClick={()=>pick(c)}
                  style={{padding:"8px 12px",cursor:"pointer",borderBottom:"1px solid #EEF2F7"}}
                  onMouseEnter={e=>e.currentTarget.style.background=C.hov}
                  onMouseLeave={e=>e.currentTarget.style.background=C.white}>
                  <p style={{margin:0,fontWeight:700,fontSize:12}}>{c.customerName} <span style={{color:C.amber}}>#{c.acNo||c.hpNumber}</span></p>
                  <p style={{margin:0,fontSize:10,color:C.txMt}}>{c.regNumber} · {c.mobile}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {sel&&(
        <div style={{background:C.stlBg,border:`2px solid ${C.rcBdr}`,borderRadius:7,padding:"13px 16px"}}>
          <div style={{background:C.rcHdr,borderRadius:5,padding:"5px 12px",marginBottom:11}}>
            <span style={{color:"#fff",fontWeight:700,fontSize:12}}>Settlement Creation</span>
          </div>
          {/* Header row */}
          <div style={{display:"grid",gridTemplateColumns:"auto 1fr auto 1fr auto 1fr auto 1fr",
            gap:"5px 8px",alignItems:"center",marginBottom:10}}>
            <span style={{fontSize:11,fontWeight:600}}>HP No</span>
            <Inp v={sel.acNo||sel.hpNumber} ro sx={{fontWeight:700,fontFamily:"'IBM Plex Mono',monospace"}}/>
            <span style={{fontSize:11,fontWeight:600}}>Reg No</span>
            <Inp v={sel.regNumber||""} ro/>
            <span style={{fontSize:11,fontWeight:600}}>Rcpt No</span>
            <Inp v={`STL-${Date.now().toString(36).slice(-4).toUpperCase()}`} ro sx={{fontFamily:"'IBM Plex Mono',monospace"}}/>
            <span style={{fontSize:11,fontWeight:600}}>Date</span>
            <Inp v={sDate} on={e=>setSDate(e.target.value)} type="date"/>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"auto 1fr",gap:"5px 8px",alignItems:"center",marginBottom:10}}>
            <span style={{fontSize:11,fontWeight:600}}>Party Name</span>
            <Inp v={sel.customerName} ro sx={{fontWeight:700}}/>
          </div>

          {/* Settlement type row */}
          <div style={{display:"flex",gap:14,alignItems:"center",marginBottom:11,background:"rgba(255,255,255,.3)",borderRadius:5,padding:"8px 12px",flexWrap:"wrap"}}>
            {["Normal","Due Red","Flat","Dim"].map(t=>(
              <label key={t} style={{display:"flex",alignItems:"center",gap:5,fontSize:12,cursor:"pointer",fontWeight:sType===t?700:400}}>
                <input type="radio" name="sType" value={t} checked={sType===t} onChange={()=>setSType(t)} style={{accentColor:C.green}}/>{t}
                {t==="Due Red"&&<Inp v={dueRed} on={e=>setDueRed(e.target.value)} type="number" sx={{width:60}}/>}
                {t==="Flat"&&<Inp v={flat} on={e=>setFlat(e.target.value)} type="number" sx={{width:60}}/>}
                {t==="Dim"&&<Inp v={dim} on={e=>setDim(e.target.value)} type="number" sx={{width:60}}/>}
              </label>
            ))}
            <label style={{display:"flex",alignItems:"center",gap:5,fontSize:12,cursor:"pointer",marginLeft:"auto"}}>
              <input type="checkbox" checked={flatMonthly} onChange={e=>setFlatMonthly(e.target.checked)} style={{accentColor:C.green}}/>Flat Monthly
            </label>
          </div>

          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
            {/* Left — amounts */}
            <div>
              {[["Principle",principle,setPrin],["Interest",interest,setInt],
                ["Default",defAmt,setDefAmt],["Hand Loan",hlAmt,setHlAmt],["Add/Less",addLess,setAddLess]].map(([l,v,fn])=>(
                <div key={l} style={{display:"flex",alignItems:"center",marginBottom:6}}>
                  <span style={{fontSize:12,width:90,flexShrink:0}}>
                    <span style={{fontWeight:500,color:C.tx}}>{l}</span> :
                  </span>
                  <Inp v={v} on={e=>fn(e.target.value)} type="number"
                    sx={{flex:1,textAlign:"right",fontFamily:"'IBM Plex Mono',monospace"}}/>
                </div>
              ))}
              <div style={{display:"flex",alignItems:"center",marginBottom:6}}>
                <span style={{fontSize:13,fontWeight:800,width:90,flexShrink:0}}>Total :</span>
                <Inp v={fmtN(total)} ro sx={{flex:1,textAlign:"right",fontWeight:800,fontSize:13,fontFamily:"'IBM Plex Mono',monospace"}}/>
              </div>
              <div style={{display:"flex",alignItems:"center"}}>
                <span style={{fontSize:12,width:90,flexShrink:0}}>Pay Mode :</span>
                <Sel v={mode} on={e=>setMode(e.target.value)} opts={PAY_MODES} sx={{flex:1}}/>
              </div>
            </div>
            {/* Right — photo + info */}
            <div>
              <div style={{display:"grid",gridTemplateColumns:"120px 1fr",gap:10,marginBottom:8}}>
                <div style={{height:120,background:"rgba(255,255,255,.3)",border:`1.5px dashed ${C.rcBdr}`,
                  borderRadius:5,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center"}}>
                  <span style={{fontSize:22,opacity:.3}}>📷</span>
                  <span style={{fontSize:10,color:"rgba(0,0,0,.3)"}}>Photo</span>
                  <div style={{fontSize:9,color:"rgba(0,0,0,.3)",marginTop:4}}>Add Party Photo Here...</div>
                </div>
                <div>
                  {[["Loan Dt",fmtD(sel.loanDate||sel.date)],["Loan Amt",fmt(sel.hpAmt||sel.loanAmount)],
                    ["Tot. Dues",sel.installments||"—"],["Paid Dues",(sel.payments||[]).length],
                    ["Pend Dues",Math.max(0,Number(sel.installments||0)-(sel.payments||[]).length)],
                    ["Paid Prin","—"],["Paid Int","—"],["Paid Default","—"],["Visit Result",sel.visitResult||"—"]].map(([l,v])=>(
                    <div key={l} style={{display:"flex",justifyContent:"space-between",fontSize:11,padding:"2px 0",borderBottom:"1px solid rgba(0,0,0,.08)"}}>
                      <span style={{color:"rgba(0,0,0,.5)"}}>{l}</span>
                      <span style={{fontWeight:600,fontFamily:"'IBM Plex Mono',monospace"}}>{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Settlement due table */}
          <div style={{overflowX:"auto",border:`1px solid ${C.rcBdr}`,borderRadius:4,marginTop:10}}>
            <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}>
              <thead>
                <tr style={{background:"rgba(0,0,0,.08)"}}>
                  <th colSpan={5} style={{padding:"4px 8px",textAlign:"center",fontSize:10,fontWeight:700,borderBottom:`1px solid ${C.rcBdr}`,borderRight:`1px solid ${C.rcBdr}`}}>Particulars</th>
                  <th colSpan={3} style={{padding:"4px 8px",textAlign:"center",fontSize:10,fontWeight:700,borderBottom:`1px solid ${C.rcBdr}`,borderRight:`1px solid ${C.rcBdr}`}}>Receivable Amount</th>
                  <th colSpan={2} style={{padding:"4px 8px",textAlign:"center",fontSize:10,fontWeight:700,borderBottom:`1px solid ${C.rcBdr}`}}>Received Amount</th>
                </tr>
                <tr style={{background:"rgba(46,122,80,.15)"}}>
                  {["Due No","Due Date","Late Days","Due","Def","Def Bal","Due","Def","Due","Def"].map((h,i)=>(
                    <th key={i} style={{padding:"4px 7px",fontWeight:700,fontSize:9,textAlign:"right",borderBottom:`1px solid ${C.rcBdr}`}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr><td colSpan={10} style={{textAlign:"center",padding:16,color:"rgba(0,0,0,.35)",fontSize:11}}>Select customer to load due schedule</td></tr>
              </tbody>
            </table>
          </div>

          {/* Bottom row */}
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:11}}>
            <div style={{display:"flex",alignItems:"center",gap:7,flex:1}}>
              <span style={{fontSize:11,color:C.txM}}>Remarks</span>
              <Inp v={rem} on={e=>setRem(e.target.value)} ph="Remarks" sx={{flex:1}}/>
            </div>
            <div style={{display:"flex",gap:10,alignItems:"center",marginLeft:12}}>
              <span style={{background:C.rLt,color:C.red,padding:"4px 10px",borderRadius:4,fontSize:11,fontWeight:700,fontFamily:"'IBM Plex Mono',monospace"}}>IRR : {irr} %</span>
              <Bt c="Cold" on={()=>{}} v="secondary" sm/>
              <label style={{display:"flex",alignItems:"center",gap:5,fontSize:11,cursor:"pointer"}}>
                <input type="checkbox" checked={byVehSale} onChange={e=>setByVeh(e.target.checked)} style={{accentColor:C.green}}/>By Veh sale
              </label>
              <label style={{display:"flex",alignItems:"center",gap:5,fontSize:11,cursor:"pointer"}}>
                <input type="checkbox" checked={verified} onChange={e=>setVerified(e.target.checked)} style={{accentColor:C.green}}/>Verified
              </label>
              <Bt c="💾 Save" on={doSettle} v="success"/>
            </div>
          </div>
        </div>
      )}
      {!sel&&<div style={{textAlign:"center",padding:"52px 0",background:C.white,borderRadius:7,border:`2px dashed ${C.bdr}`}}>
        <p style={{fontSize:34,marginBottom:10}}>🔎</p>
        <p style={{fontSize:13,color:C.txMt,fontWeight:600}}>Search for an active customer to create Settlement</p>
      </div>}
      {done&&<Mo title="Settlement Complete" onClose={()=>setDone(null)} width={420}
        footer={<><Bt c="🖨️ Print" on={()=>window.print()}/><Bt c="Close" on={()=>setDone(null)} v="outline"/></>}>
        <div style={{background:C.gLt,borderRadius:9,padding:"20px 22px",textAlign:"center"}}>
          <p style={{fontSize:34,marginBottom:8}}>✅</p>
          <h3 style={{margin:0,fontSize:16,fontWeight:800}}>{done.c.customerName}</h3>
          <p style={{margin:"4px 0",color:C.txMt}}>{done.c.acNo||done.c.hpNumber} — Account Settled ({done.type})</p>
          <p style={{margin:"12px 0 0",fontSize:24,fontWeight:800,color:C.green,fontFamily:"'IBM Plex Mono',monospace"}}>{fmt(done.total)}</p>
          <p style={{fontSize:11,color:C.txMt,marginTop:6}}>{fmtD(done.date)}</p>
        </div>
      </Mo>}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════
   HP PARTY HISTORY — F8
   Exactly matches screenshot: dark blue title, tan bg,
   A/c No (dark blue input), Regn No, Name fields,
   full payment history table below
═══════════════════════════════════════════════════════ */
const HpPartyHistory = ({customers,initCust}) => {
  const [acNo,setAcNo]=useState(initCust?.acNo||initCust?.hpNumber||"");
  const [sel,setSel]=useState(initCust||null);
  const [sRes,setSRes]=useState([]);

  useEffect(()=>{
    if(!acNo||sel){setSRes([]);return;}
    const q=acNo.toLowerCase();
    setSRes(customers.filter(c=>(c.acNo||c.hpNumber||"").toLowerCase().includes(q)||c.customerName?.toLowerCase().includes(q)).slice(0,6));
  },[acNo,sel,customers]);

  const pick=c=>{setSel(c);setAcNo(c.acNo||c.hpNumber||"");setSRes([]);};
  const clear=()=>{setSel(null);setAcNo("");setSRes([]);};
  const allPay=sel?(sel.payments||[]).map((p,i)=>({...p,idx:i+1})):[];
  const totColl=allPay.reduce((s,p)=>s+Number(p.amount||0),0);

  return (
    <div>
      {/* Panel matching screenshot exactly */}
      <div style={{border:`2px solid #3A5A9E`,borderRadius:7,overflow:"visible",marginBottom:13,maxWidth:860,position:"relative"}}>
        {/* Title bar — dark navy blue like screenshot */}
        <div style={{background:"#1B3A6C",padding:"9px 20px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <span style={{color:"#fff",fontWeight:700,fontSize:15,fontFamily:"'IBM Plex Mono',monospace",letterSpacing:"0.04em"}}>HP Party History</span>
          <span style={{color:"rgba(255,255,255,.4)",fontSize:11,fontFamily:"'IBM Plex Mono',monospace"}}>F8 · {new Date().toLocaleDateString("en-IN",{day:"2-digit",month:"2-digit",year:"numeric"})}</span>
        </div>
        {/* Fields area — tan/olive background matching screenshot */}
        <div style={{background:"#C8C89A",padding:"16px 24px 18px",position:"relative"}}>
          <div style={{display:"grid",gridTemplateColumns:"90px 14px 1fr",rowGap:10,alignItems:"center",maxWidth:700}}>
            <span style={{fontSize:13,fontWeight:600,color:"#1A2A1A"}}>A/c No</span>
            <span style={{fontSize:13,fontWeight:600,color:"#1A2A1A"}}>:</span>
            <div style={{position:"relative"}}>
              <Inp v={acNo} on={e=>{setAcNo(e.target.value);setSel(null);}}
                ph="Enter A/c No or customer name..."
                sx={{background:"#1B3A6C",color:"#fff",fontWeight:700,fontFamily:"'IBM Plex Mono',monospace",
                  border:"2px solid #3A5A9E",fontSize:13,letterSpacing:"0.05em"}}/>
              {sRes.length>0&&(
                <div style={{position:"absolute",top:"100%",left:0,right:0,background:C.white,
                  border:`1px solid ${C.bdr}`,borderRadius:"0 0 6px 6px",zIndex:200,
                  boxShadow:"0 6px 20px rgba(0,0,0,.2)"}}>
                  {sRes.map(c=>(
                    <div key={c.id} onClick={()=>pick(c)}
                      style={{padding:"8px 12px",cursor:"pointer",borderBottom:"1px solid #EEF2F7",
                        display:"flex",justifyContent:"space-between"}}
                      onMouseEnter={e=>e.currentTarget.style.background=C.hov}
                      onMouseLeave={e=>e.currentTarget.style.background=C.white}>
                      <div>
                        <p style={{margin:0,fontWeight:700,fontSize:12}}>{c.customerName}
                          <span style={{color:C.amber,marginLeft:8,fontFamily:"'IBM Plex Mono',monospace"}}>#{c.acNo||c.hpNumber}</span></p>
                        <p style={{margin:0,fontSize:10,color:C.txMt,fontFamily:"'IBM Plex Mono',monospace"}}>{c.regNumber||"—"} · {c.mobile}</p>
                      </div>
                      <Bdg c={c.status} color={c.status==="active"?"green":"red"}/>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <span style={{fontSize:13,fontWeight:600,color:"#1A2A1A"}}>Regn No</span>
            <span style={{fontSize:13,fontWeight:600,color:"#1A2A1A"}}>:</span>
            <Inp v={sel?.regNumber||""} ro
              sx={{background:"rgba(255,255,255,.55)",fontFamily:"'IBM Plex Mono',monospace"}}/>
            <span style={{fontSize:13,fontWeight:600,color:"#1A2A1A"}}>Name</span>
            <span style={{fontSize:13,fontWeight:600,color:"#1A2A1A"}}>:</span>
            <Inp v={sel?.customerName||""} ro
              sx={{background:"rgba(255,255,255,.55)",fontWeight:700,width:"100%"}}/>
          </div>
          {sel&&(
            <Bt c="✕ Clear" on={clear} v="secondary" sm
              sx={{position:"absolute",top:16,right:16,fontSize:10}}/>
          )}
        </div>
      </div>

      {sel&&(
        <>
          {/* Summary stats bar */}
          <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:10,marginBottom:13}}>
            <SC label="Total Receipts"   value={allPay.length}                     color={C.blue}/>
            <SC label="Total Collected"  value={fmt(totColl)}                      color={C.green}/>
            <SC label="HP / Loan Amt"    value={fmt(sel.hpAmt||sel.loanAmount)}    color="#7C3AED"/>
            <SC label="Next Due Date"    value={fmtD(sel.nextDueDate)}             color={ld(sel.nextDueDate)>0?C.red:C.amber}/>
            <SC label="Account Status"   value={sel.status}
              color={sel.status==="active"?C.green:sel.status==="closed"?C.blue:C.red}/>
          </div>
          {/* Detailed history table */}
          <TW>
            <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
              <thead>
                <tr style={{background:"#1B3A6C"}}>
                  {["#","Receipt No","Date","Amount","Mode","EMI Amt","Late Days","Late Fine","Collector","Remarks"].map(h=>(
                    <th key={h} style={{padding:"7px 10px",color:"#fff",fontWeight:700,fontSize:11,
                      textAlign:["Amount","EMI Amt","Late Fine"].includes(h)?"right":"left",
                      whiteSpace:"nowrap",borderRight:"1px solid rgba(255,255,255,.1)"}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {allPay.length?(
                  allPay.map((p,i)=>(
                    <tr key={p.id} className="tr" style={{background:i%2?C.str:C.white}}>
                      <TD c={<span style={{color:C.txMt,fontFamily:"'IBM Plex Mono',monospace"}}>{p.idx}</span>} ct/>
                      <TD c={<span style={{color:C.amber,fontWeight:700,fontFamily:"'IBM Plex Mono',monospace"}}>{p.rcptNo}</span>}/>
                      <TD c={fmtD(p.date)}/>
                      <TD c={<span style={{fontWeight:800,color:C.green,fontFamily:"'IBM Plex Mono',monospace"}}>{fmt(p.amount)}</span>} r/>
                      <TD c={<Bdg c={p.mode||"Cash"} color="blue"/>}/>
                      <TD c={fmtN(p.emiAmount)} r mn/>
                      <TD c={p.lateDays>0?<Bdg c={`${p.lateDays}d`} color="red"/>:<Bdg c="0" color="green"/>} ct/>
                      <TD c={p.lateCharge>0?<span style={{color:C.red,fontFamily:"'IBM Plex Mono',monospace"}}>{fmtN(p.lateCharge)}</span>:<span style={{color:C.txMt}}>—</span>} r/>
                      <TD c={p.collector||"—"}/>
                      <TD c={p.remarks||"—"} sm/>
                    </tr>
                  ))
                ):(
                  <tr><td colSpan={10} style={{textAlign:"center",padding:36,color:C.txMt,fontSize:13}}>
                    No payment history found for <strong>{sel.customerName}</strong>.
                  </td></tr>
                )}
              </tbody>
              {allPay.length>0&&(
                <tfoot>
                  <tr style={{background:"#E8F5E9",borderTop:`2px solid ${C.green}`}}>
                    <td colSpan={3} style={{padding:"8px 10px",fontWeight:800,fontSize:13,textAlign:"right",color:C.tx}}>Grand Total</td>
                    <td style={{padding:"8px 10px",textAlign:"right",fontWeight:800,fontSize:15,
                      color:C.green,fontFamily:"'IBM Plex Mono',monospace"}}>{fmt(totColl)}</td>
                    <td colSpan={6}/>
                  </tr>
                </tfoot>
              )}
            </table>
          </TW>
        </>
      )}
      {!sel&&(
        <div style={{textAlign:"center",padding:"56px 0",background:C.white,borderRadius:7,
          border:`2px dashed ${C.bdr}`,color:C.txMt}}>
          <p style={{fontSize:34,marginBottom:10}}>📋</p>
          <p style={{fontWeight:700,fontSize:14}}>HP Party History</p>
          <p style={{fontSize:12,marginTop:8}}>Type an A/c No or customer name in the field above to search</p>
          <p style={{fontSize:11,marginTop:6}}>Press <strong style={{color:C.amber}}>F8</strong> anywhere to open this screen</p>
        </div>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════
   VOUCHER ENTRY — matches Image 7 exactly
   F4-Contra, F5-Payment, F6-Receipt, F7-Journal,
   F8-Sales, F9-Purchase, F10-Memo
═══════════════════════════════════════════════════════ */
const VoucherEntry = ({addLog,user}) => {
  const [vchType,setVchType]=useState("Receipt"),[vchNo,setVchNo]=useState("1");
  const [vchDate,setVchDate]=useState(tod()),[rows,setRows]=useState([{id:gid(),type:"Cr",particulars:"",credit:"",debit:""}]);
  const [narration,setNarration]=useState(""),[carry,setCarry]=useState(false);
  const [saved,setSaved]=useState([]);

  const addRow=()=>setRows(r=>[...r,{id:gid(),type:"Cr",particulars:"",credit:"",debit:""}]);
  const updRow=(id,k,v)=>setRows(r=>r.map(row=>row.id===id?{...row,[k]:v}:row));
  const delRow=id=>setRows(r=>r.filter(row=>row.id!==id));
  const totCredit=rows.reduce((s,r)=>s+Number(r.credit||0),0);
  const totDebit=rows.reduce((s,r)=>s+Number(r.debit||0),0);
  const saveVch=()=>{
    const v={id:gid(),vchType,vchNo,date:vchDate,rows:[...rows],narration,createdBy:user.name,createdAt:new Date().toISOString()};
    setSaved(p=>[...p,v]);
    addLog({action:"VOUCHER",entity:"Voucher",entityId:v.id,details:`${vchType} Vch No ${vchNo}: Cr ${fmt(totCredit)} Dr ${fmt(totDebit)}`});
    setVchNo(n=>String(Number(n)+1));setRows([{id:gid(),type:"Cr",particulars:"",credit:"",debit:""}]);setNarration("");
  };

  const VCH_TABS=[["F4","Contra"],["F5","Payment"],["F6","Receipt"],["F7","Journal"],["F8","Sales"],["F9","Purchase"],["F10","Memo"]];

  return (
    <div>
      {/* Orange/tan background like screenshot */}
      <div style={{background:"#D4956A",border:"2px solid #A0622A",borderRadius:7,padding:"14px 18px"}}>
        <div style={{marginBottom:12,background:"rgba(255,255,255,.15)",borderRadius:4,padding:"4px 10px"}}>
          <span style={{fontWeight:700,fontSize:14,color:"#fff"}}>Voucher Entry</span>
        </div>
        {/* Header */}
        <div style={{display:"grid",gridTemplateColumns:"auto 1fr auto 1fr auto 1fr",gap:"6px 12px",alignItems:"center",marginBottom:12}}>
          <span style={{fontSize:12,fontWeight:600}}>Vch Type :</span>
          <Sel v={vchType} on={e=>setVchType(e.target.value)} opts={VCH_TYPES}/>
          <span style={{fontSize:12,fontWeight:600}}>Vch No :</span>
          <Inp v={vchNo} on={e=>setVchNo(e.target.value)} sx={{fontFamily:"'IBM Plex Mono',monospace",fontWeight:700}}/>
          <span style={{fontSize:12,fontWeight:600}}>Date :</span>
          <Inp v={vchDate} on={e=>setVchDate(e.target.value)} type="date"/>
        </div>

        {/* Entry table */}
        <div style={{background:"rgba(255,255,255,.85)",borderRadius:5,overflow:"hidden",marginBottom:10}}>
          <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
            <thead><tr style={{background:"#3CB8C0"}}>
              <th style={{padding:"7px 9px",fontWeight:700,fontSize:11,color:"#fff",textAlign:"left",width:50}}>Type</th>
              <th style={{padding:"7px 9px",fontWeight:700,fontSize:11,color:"#fff",textAlign:"left"}}>Particulars</th>
              <th style={{padding:"7px 9px",fontWeight:700,fontSize:11,color:"#fff",textAlign:"right",width:130}}>Credit</th>
              <th style={{padding:"7px 9px",fontWeight:700,fontSize:11,color:"#fff",textAlign:"right",width:130}}>Debit</th>
              <th style={{padding:"7px 9px",width:30}}/>
            </tr></thead>
            <tbody>
              {rows.map((row,i)=>(
                <tr key={row.id} style={{background:i%2?C.str:C.white}}>
                  <td style={{padding:"4px 6px"}}>
                    <Sel v={row.type} on={e=>updRow(row.id,"type",e.target.value)} opts={["Cr","Dr"]} sx={{width:50}}/>
                  </td>
                  <td style={{padding:"4px 6px"}}>
                    <Inp v={row.particulars} on={e=>updRow(row.id,"particulars",e.target.value)} ph="Ledger / Account name"/>
                  </td>
                  <td style={{padding:"4px 6px"}}>
                    <Inp v={row.credit} on={e=>updRow(row.id,"credit",e.target.value)} type="number" sx={{textAlign:"right",fontFamily:"'IBM Plex Mono',monospace"}}/>
                  </td>
                  <td style={{padding:"4px 6px"}}>
                    <Inp v={row.debit} on={e=>updRow(row.id,"debit",e.target.value)} type="number" sx={{textAlign:"right",fontFamily:"'IBM Plex Mono',monospace"}}/>
                  </td>
                  <td style={{padding:"4px 6px",textAlign:"center"}}>
                    <button onClick={()=>delRow(row.id)} style={{background:"none",border:"none",color:C.red,cursor:"pointer",fontSize:14}}>×</button>
                  </td>
                </tr>
              ))}
              {/* Total row */}
              <tr style={{background:"#EBF5EC",borderTop:`2px solid ${C.bdr}`}}>
                <td colSpan={2} style={{padding:"6px 9px",fontWeight:700,fontSize:12,textAlign:"right"}}>Total</td>
                <td style={{padding:"6px 9px",fontWeight:800,textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",color:C.green}}>{fmtN(totCredit)}</td>
                <td style={{padding:"6px 9px",fontWeight:800,textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",color:C.red}}>{fmtN(totDebit)}</td>
                <td/>
              </tr>
            </tbody>
          </table>
        </div>
        <Bt c="+ Add Row" on={addRow} v="secondary" sm sx={{marginBottom:10}}/>

        {/* Narration */}
        <div style={{marginBottom:11}}>
          <span style={{fontSize:12,fontWeight:600,textDecoration:"underline"}}>Narration :</span>
          <Inp v={narration} on={e=>setNarration(e.target.value)} rows={2} ph="Enter narration..." sx={{marginTop:5}}/>
        </div>

        {/* Save + Carry */}
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
          <label style={{display:"flex",alignItems:"center",gap:6,fontSize:12,cursor:"pointer"}}>
            <input type="checkbox" checked={carry} onChange={e=>setCarry(e.target.checked)} style={{accentColor:C.green}}/> Carry Voucher
          </label>
          <Bt c="💾 Save" on={saveVch} v="success" sx={{padding:"8px 28px"}}/>
        </div>

        {/* Voucher type tabs — F4 through F10 */}
        <div style={{display:"flex",gap:0,borderTop:`1px solid rgba(255,255,255,.3)`,paddingTop:10}}>
          {VCH_TABS.map(([sc,label],i)=>(
            <button key={label} onClick={()=>{setVchType(label==="Contra"?"Contra":label==="Payment"?"Payment":label==="Receipt"?"Receipt":label==="Journal"?"Journal":label==="Sales"?"Sales":label==="Purchase"?"Purchase":"Memo");}}
              style={{flex:1,padding:"6px 4px",border:`1px solid rgba(255,255,255,.3)`,
                background:vchType===label?"rgba(255,255,255,.3)":"rgba(255,255,255,.1)",
                color:"#fff",fontWeight:700,fontSize:11,cursor:"pointer",fontFamily:"inherit",
                borderRadius:i===0?"4px 0 0 4px":i===VCH_TABS.length-1?"0 4px 4px 0":"0"}}>
              <span style={{fontSize:9,opacity:.7}}>{sc}-</span>{label}
            </button>
          ))}
        </div>
      </div>

      {/* Saved vouchers list */}
      {saved.length>0&&(
        <div style={{marginTop:14}}>
          <p style={{fontWeight:700,fontSize:13,marginBottom:9}}>💾 Saved Vouchers</p>
          <TW>
            <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
              <thead><tr>{["Vch No","Type","Date","Credit","Debit","Narration","By"].map(h=><TH key={h} c={h} r={["Credit","Debit"].includes(h)}/>)}</tr></thead>
              <tbody>{[...saved].reverse().map((v,i)=>(
                <tr key={v.id} className="tr" style={{background:i%2?C.str:C.white}}>
                  <TD c={v.vchNo} mn bold/><TD c={<Bdg c={v.vchType} color="blue"/>}/>
                  <TD c={fmtD(v.date)}/><TD c={<span style={{color:C.green}}>{fmtN(v.rows.reduce((s,r)=>s+Number(r.credit||0),0))}</span>} r mn/>
                  <TD c={<span style={{color:C.red}}>{fmtN(v.rows.reduce((s,r)=>s+Number(r.debit||0),0))}</span>} r mn/>
                  <TD c={v.narration||"—"} sm/><TD c={v.createdBy} sm/>
                </tr>
              ))}</tbody>
            </table>
          </TW>
        </div>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════
   REMAINING PAGES (Reports, Accounts, Features)
═══════════════════════════════════════════════════════ */
const DueRpt = ({customers}) => {
  const now=new Date();now.setHours(0,0,0,0);
  const [fy,setFy]=useState("all"),[filter,setFilter]=useState("overdue");
  const list=useMemo(()=>{
    let r=customers.filter(c=>(fy==="all"||c.financialYear===fy)&&c.status==="active");
    if(filter==="overdue")r=r.filter(c=>c.nextDueDate&&new Date(c.nextDueDate)<now);
    if(filter==="today")r=r.filter(c=>c.nextDueDate===tod());
    return r.map(c=>({...c,ldd:ld(c.nextDueDate),lf:ld(c.nextDueDate)*Number(c.latePerDay||0)})).sort((a,b)=>b.ldd-a.ldd);
  },[customers,fy,filter]);
  const totDue=list.reduce((s,c)=>s+Number(c.emiAmt||c.emiAmount||0)+c.lf,0);
  return <div>
    <div style={{display:"flex",gap:10,marginBottom:11,alignItems:"center",flexWrap:"wrap"}}>
      <Sel v={fy} on={e=>setFy(e.target.value)} opts={[{value:"all",label:"All Years"},...FY.map(y=>({value:y,label:y}))]} sx={{width:140}}/>
      <Sel v={filter} on={e=>setFilter(e.target.value)} opts={[{value:"all",label:"All Active"},{value:"overdue",label:"Overdue Only"},{value:"today",label:"Due Today"}]} sx={{width:140}}/>
      <div style={{marginLeft:"auto",display:"flex",gap:10,alignItems:"center"}}>
        <Bdg c={`${list.length} accounts`} color="blue"/>
        <span style={{fontWeight:800,fontSize:13,color:C.red,fontFamily:"'IBM Plex Mono',monospace"}}>Total: {fmt(totDue)}</span>
      </div>
    </div>
    <TW><table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
      <thead><tr>{[["A/c No"],["Customer"],["Mobile"],["Reg No"],["Vehicle"],["Due Date"],["Late Days","ct"],["EMI","r"],["Late Fine","r"],["Total Due","r"]].map(([h,a])=><TH key={h} c={h} r={a==="r"} ct={a==="ct"}/>)}</tr></thead>
      <tbody>
        {!list.length&&<tr><td colSpan={10} style={{textAlign:"center",padding:32,color:C.txMt}}>No records.</td></tr>}
        {list.map((c,i)=><tr key={c.id} className="tr" style={{background:i%2?C.str:C.white}}>
          <TD c={<span style={{color:C.amber,fontWeight:800,fontFamily:"'IBM Plex Mono',monospace"}}>{c.acNo||c.hpNumber}</span>}/>
          <TD c={c.customerName} bold/><TD c={c.mobile} mn/><TD c={c.regNumber||"—"} mn/><TD c={c.vehicleName||c.vehicleModel}/>
          <TD c={<span style={{color:C.red}}>{fmtD(c.nextDueDate)}</span>}/>
          <TD c={<Bdg c={`${c.ldd}d`} color={c.ldd>30?"red":c.ldd>7?"amber":"green"}/>} ct/>
          <TD c={fmtN(c.emiAmt||c.emiAmount)} r mn/><TD c={<span style={{color:C.red}}>{fmtN(c.lf)}</span>} r mn/>
          <TD c={<span style={{fontWeight:800,color:C.red,fontFamily:"'IBM Plex Mono',monospace"}}>{fmtN(Number(c.emiAmt||c.emiAmount||0)+c.lf)}</span>} r/>
        </tr>)}
      </tbody>
    </table></TW>
  </div>;
};

const CollRpt = ({customers}) => {
  const mo=new Date();const fm=`${mo.getFullYear()}-${String(mo.getMonth()+1).padStart(2,"0")}`;
  const [from,setFrom]=useState(`${fm}-01`),[to,setTo]=useState(tod());
  const allPay=useMemo(()=>customers.flatMap(c=>(c.payments||[]).map(p=>({...p,cust:c}))),[customers]);
  const fil=useMemo(()=>allPay.filter(p=>p.date>=from&&p.date<=to).sort((a,b)=>b.date.localeCompare(a.date)),[allPay,from,to]);
  const total=fil.reduce((s,p)=>s+Number(p.amount||0),0);
  const byMode=fil.reduce((m,p)=>{m[p.mode]=(m[p.mode]||0)+Number(p.amount||0);return m;},{});
  return <div>
    <div style={{display:"flex",gap:10,marginBottom:11,alignItems:"center",flexWrap:"wrap"}}>
      <span style={{fontSize:12,fontWeight:600}}>From:</span><Inp v={from} on={e=>setFrom(e.target.value)} type="date" sx={{width:140}}/>
      <span style={{fontSize:12,fontWeight:600}}>To:</span><Inp v={to} on={e=>setTo(e.target.value)} type="date" sx={{width:140}}/>
      <div style={{marginLeft:"auto",display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
        {Object.entries(byMode).map(([m,a])=><Bdg key={m} c={`${m}: ${fmt(a)}`} color="blue"/>)}
        <span style={{fontWeight:800,fontSize:13,color:C.green,fontFamily:"'IBM Plex Mono',monospace"}}>{fmt(total)}</span>
      </div>
    </div>
    <TW><table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
      <thead><tr>{[["Date"],["Receipt No"],["Customer"],["A/c No"],["Vehicle"],["EMI","r"],["Fine","r"],["Amount","r"],["Mode"],["Collector"]].map(([h,a])=><TH key={h} c={h} r={a==="r"}/>)}</tr></thead>
      <tbody>
        {!fil.length&&<tr><td colSpan={10} style={{textAlign:"center",padding:32,color:C.txMt}}>No payments for period.</td></tr>}
        {fil.map((p,i)=><tr key={p.id} className="tr" style={{background:i%2?C.str:C.white}}>
          <TD c={fmtD(p.date)}/><TD c={p.rcptNo} mn bold col={C.amber}/>
          <TD c={p.cust.customerName} bold/><TD c={p.cust.acNo||p.cust.hpNumber} mn/>
          <TD c={p.cust.vehicleName||p.cust.vehicleModel}/><TD c={fmtN(p.emiAmount)} r mn/>
          <TD c={p.lateCharge>0?<span style={{color:C.red}}>{fmtN(p.lateCharge)}</span>:"—"} r mn/>
          <TD c={<span style={{fontWeight:800,color:C.green,fontFamily:"'IBM Plex Mono',monospace"}}>{fmtN(p.amount)}</span>} r/>
          <TD c={<Bdg c={p.mode} color="blue"/>}/><TD c={p.collector}/>
        </tr>)}
      </tbody>
    </table></TW>
  </div>;
};

const PnLRpt = ({customers,expenses}) => {
  const [fy,setFy]=useState("2026-2027");
  const fyChk=d=>{if(!d)return false;const dt=new Date(d);const y=parseInt(fy);return(dt.getFullYear()===y&&dt.getMonth()>=3)||(dt.getFullYear()===y+1&&dt.getMonth()<3);};
  const fyPay=customers.flatMap(c=>c.payments||[]).filter(p=>fyChk(p.date));
  const fyExp=(expenses||[]).filter(e=>fyChk(e.date));
  const totColl=fyPay.reduce((s,p)=>s+Number(p.amount||0),0);
  const totFine=fyPay.reduce((s,p)=>s+Number(p.lateCharge||0),0);
  const totExp=fyExp.reduce((s,e)=>s+Number(e.amount||0),0);
  const net=totColl-totExp;
  const byCat=fyExp.reduce((m,e)=>{m[e.category]=(m[e.category]||0)+Number(e.amount||0);return m;},{});
  return <div>
    <div style={{display:"flex",gap:10,marginBottom:14,alignItems:"center"}}><span style={{fontWeight:700,fontSize:13}}>Financial Year:</span><Sel v={fy} on={e=>setFy(e.target.value)} opts={FY} sx={{width:150}}/></div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:11,marginBottom:13}}>
      <SC label="Total Collection" value={fmt(totColl)} color={C.green} icon="💰"/>
      <SC label="Late Fine" value={fmt(totFine)} color={C.amber} icon="⏰"/>
      <SC label="Total Expenses" value={fmt(totExp)} color={C.red} icon="💸"/>
      <SC label="Net Profit" value={fmt(net)} color={net>=0?C.green:C.red} icon={net>=0?"📈":"📉"}/>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:13}}>
      <div style={{background:C.white,borderRadius:7,border:`1px solid ${C.bdr}`,padding:"13px 15px"}}>
        <p style={{fontWeight:700,fontSize:13,margin:"0 0 10px"}}>💰 Income</p>
        {[["EMI Collection",fmt(totColl-totFine)],["Late Fine",fmt(totFine)],["Gross",fmt(totColl)]].map(([l,v])=>(
          <div key={l} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:"1px solid #EEF2F7",fontSize:13}}>
            <span style={{color:C.txMt}}>{l}</span><span style={{fontWeight:800,color:C.green,fontFamily:"'IBM Plex Mono',monospace"}}>{v}</span>
          </div>
        ))}
        <div style={{display:"flex",justifyContent:"space-between",padding:"8px 0",marginTop:4,borderTop:`2px solid ${C.hdr}`}}>
          <span style={{fontWeight:800,fontSize:14}}>Net Profit</span>
          <span style={{fontWeight:800,fontSize:16,color:net>=0?C.green:C.red,fontFamily:"'IBM Plex Mono',monospace"}}>{fmt(net)}</span>
        </div>
      </div>
      <div style={{background:C.white,borderRadius:7,border:`1px solid ${C.bdr}`,padding:"13px 15px"}}>
        <p style={{fontWeight:700,fontSize:13,margin:"0 0 10px"}}>💸 Expenses</p>
        {Object.entries(byCat).length?Object.entries(byCat).map(([cat,amt])=>(
          <div key={cat} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:"1px solid #EEF2F7",fontSize:13}}>
            <span style={{color:C.txMt}}>{cat}</span><span style={{fontWeight:700,color:C.red,fontFamily:"'IBM Plex Mono',monospace"}}>{fmt(amt)}</span>
          </div>
        )):<p style={{color:C.txMt,fontSize:12}}>No expenses for this FY.</p>}
      </div>
    </div>
  </div>;
};

const GenSetup=({settings,onSave})=>{const[f,setF]=useState(settings||DEF_SETTINGS);const sC=k=>e=>setF(p=>({...p,company:{...p.company,[k]:e.target.value}}));const sR=k=>e=>setF(p=>({...p,[k]:e.target.value}));return <div><div style={{background:C.white,borderRadius:7,border:`1px solid ${C.bdr}`,padding:"13px 17px",marginBottom:13}}><p style={{fontWeight:700,fontSize:13,margin:"0 0 11px"}}>🏢 Company Information</p><div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"9px 14px"}}><Fd label="Company Name"><Inp v={f.company.name} on={sC("name")} ph="Company name"/></Fd><Fd label="Branch"><Inp v={f.company.branch} on={sC("branch")} ph="Branch"/></Fd><Fd label="City"><Inp v={f.company.city} on={sC("city")} ph="City"/></Fd><Fd label="Phone"><Inp v={f.company.phone} on={sC("phone")} ph="Phone"/></Fd><Fd label="Financial Year"><Sel v={f.company.fy} on={sC("fy")} opts={FY}/></Fd><Fd label="HP No Prefix"><Inp v={f.company.hpPrefix} on={sC("hpPrefix")} ph="B"/></Fd></div><p style={{fontWeight:700,fontSize:13,margin:"13px 0 9px"}}>🧾 Voucher Settings</p><div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"9px 14px"}}><Fd label="Receipt Prefix"><Inp v={f.receiptPrefix} on={sR("receiptPrefix")} ph="RCP"/></Fd><Fd label="Next Receipt No"><Inp v={f.nextRcptNo} on={sR("nextRcptNo")} type="number"/></Fd><Fd label="Late Charge/Day (₹)"><Inp v={f.latePerDay} on={sR("latePerDay")} type="number" ph="2"/></Fd></div></div><div style={{display:"flex",justifyContent:"flex-end"}}><Bt c="💾 Save Settings" on={()=>onSave(f)}/></div></div>;};
const UserMgmt=({users,onSave})=>{const[show,setShow]=useState(false),[edit,setEdit]=useState(null),[f,setF]=useState({username:"",password:"",name:"",role:"staff",active:true});const s=k=>e=>setF(p=>({...p,[k]:e.target.type==="checkbox"?e.target.checked:e.target.value}));const openAdd=()=>{setF({username:"",password:"",name:"",role:"staff",active:true});setEdit(null);setShow(true);};const openEdit=u=>{setF({...u});setEdit(u);setShow(true);};const save=()=>{if(!f.username||!f.password||!f.name){alert("All fields required.");return;}onSave(edit?users.map(u=>u.id===edit.id?{...u,...f}:u):[...users,{...f,id:gid()}]);setShow(false);};return <div><div style={{display:"flex",justifyContent:"flex-end",marginBottom:11}}><Bt c="+ Add User" on={openAdd}/></div><TW><table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}><thead><tr>{["Name","Username","Role","Status","Actions"].map(h=><TH key={h} c={h}/>)}</tr></thead><tbody>{users.map((u,i)=><tr key={u.id} className="tr" style={{background:i%2?C.str:C.white}}><TD c={u.name} bold/><TD c={u.username} mn/><TD c={<Bdg c={u.role} color={u.role==="admin"?"red":u.role==="manager"?"amber":u.role==="agent"?"blue":"green"}/>} ct/><TD c={<Bdg c={u.active?"Active":"Inactive"} color={u.active?"green":""}/>} ct/><TD c={<div style={{display:"flex",gap:5}}><Bt c="Edit" on={()=>openEdit(u)} sm/>{u.id!=="u1"&&<Bt c="Del" on={()=>onSave(users.filter(x=>x.id!==u.id))} v="danger" sm/>}</div>}/></tr>)}</tbody></table></TW>{show&&<Mo title={edit?"Edit User":"New User"} onClose={()=>setShow(false)} width={440} footer={<><Bt c="Cancel" on={()=>setShow(false)} v="outline"/><Bt c="Save" on={save}/></>}><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"10px 14px"}}><Fd label="Full Name" span="2"><Inp v={f.name} on={s("name")} ph="Full name"/></Fd><Fd label="Username"><Inp v={f.username} on={s("username")}/></Fd><Fd label="Password"><Inp v={f.password} on={s("password")} type="password"/></Fd><Fd label="Role"><Sel v={f.role} on={s("role")} opts={["admin","manager","staff","agent"]}/></Fd><Fd label="Status"><label style={{display:"flex",alignItems:"center",gap:8,fontSize:12,cursor:"pointer",marginTop:6}}><input type="checkbox" checked={!!f.active} onChange={s("active")} style={{accentColor:C.amber,width:15,height:15}}/>Active</label></Fd></div></Mo>}</div>;};
const AuditHist=({logs})=><TW><table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}><thead><tr>{["Timestamp","Action","Entity","Details","User"].map(h=><TH key={h} c={h}/>)}</tr></thead><tbody>{[...(logs||[])].reverse().map((l,i)=><tr key={l.id} className="tr" style={{background:i%2?C.str:C.white}}><TD c={new Date(l.ts).toLocaleString("en-IN")} sm mn/><TD c={<Bdg c={l.action} color={l.action==="DELETE"?"red":l.action==="PAYMENT"?"green":l.action==="SETTLEMENT"?"purple":l.action==="EDIT"?"amber":"blue"}/>} ct/><TD c={l.entity}/><TD c={l.details}/><TD c={l.user}/></tr>)}{!(logs||[]).length&&<tr><td colSpan={5} style={{textAlign:"center",padding:32,color:C.txMt}}>No audit logs.</td></tr>}</tbody></table></TW>;
const BackupPage=({customers,expenses,users,settings,onRestore})=>{const[txt,setTxt]=useState(""),[msg,setMsg]=useState(""),[tab,setTab]=useState("export");const showMsg=m=>{setMsg(m);setTimeout(()=>setMsg(""),3500);};const doExp=()=>{const d=JSON.stringify({customers,expenses,users,settings,version:VER,exportedAt:new Date().toISOString()},null,2);const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([d],{type:"application/json"}));a.download=`projectfree-backup-${tod()}.json`;a.click();showMsg("✅ Backup exported!");};const doImp=()=>{try{const d=JSON.parse(txt);if(!d.customers){showMsg("❌ Invalid backup.");return;}if(window.confirm(`Import ${d.customers.length} records?`)){onRestore(d);setTxt("");showMsg(`✅ Imported ${d.customers.length} customers.`);}}catch{showMsg("❌ Invalid JSON.");}};const stats=[["Customers",customers.length,"blue"],["Payments",customers.reduce((s,c)=>s+(c.payments||[]).length,0),"green"],["Expenses",(expenses||[]).length,"red"],["Users",(users||[]).length,"amber"]];return <div>{msg&&<div style={{background:msg.startsWith("✅")?C.gLt:C.rLt,color:msg.startsWith("✅")?"#065F46":"#991B1B",padding:"10px 13px",borderRadius:7,marginBottom:13,fontWeight:700,fontSize:13}}>{msg}</div>}<div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:11,marginBottom:13}}>{stats.map(([l,v,c])=><SC key={l} label={l} value={v} color={C[c]||C.blue}/>)}</div><div style={{display:"flex",gap:8,marginBottom:0}}>{["export","import"].map(t=><button key={t} onClick={()=>setTab(t)} style={{padding:"7px 16px",border:`2px solid ${tab===t?C.amber:C.bdr}`,borderBottom:"none",borderRadius:"7px 7px 0 0",background:tab===t?C.white:"#E8EEF5",fontWeight:700,fontSize:12,cursor:"pointer",color:tab===t?C.amber:C.txMt,fontFamily:"inherit"}}>{t==="export"?"📤 Export":"📥 Import"}</button>)}</div><div style={{background:C.white,border:`1px solid ${C.bdr}`,borderRadius:"0 7px 7px 7px",padding:"18px 20px"}}>{tab==="export"?(<div><p style={{fontSize:13,color:C.txMt,marginBottom:13}}>Export all data as JSON backup file.</p><Bt c="⬇️ Download Backup" on={doExp} v="success" sx={{padding:"9px 22px"}}/></div>):(<div><p style={{fontSize:13,color:C.txMt,marginBottom:10}}>Paste JSON from a backup file to restore.</p><Inp v={txt} on={e=>setTxt(e.target.value)} ph="Paste backup JSON here..." rows={7} sx={{marginBottom:10,fontFamily:"'IBM Plex Mono',monospace",fontSize:11}}/><Bt c="⬆️ Import & Restore" on={doImp} dis={!txt} v="success" sx={{padding:"9px 22px"}}/></div>)}</div></div>;};
const DueSched=({cust,onClose})=>{const paid=(cust.payments||[]).length;const total=Number(cust.installments||12);const rows=Array.from({length:total},(_,i)=>{const dueDate=addM(cust.nextDueDate||cust.loanDate,i);const isPaid=i<paid;const isOver=!isPaid&&dueDate&&new Date(dueDate)<new Date();const ldd=isOver?ld(dueDate):0;const lf=ldd*Number(cust.latePerDay||0);return{dueNo:i+1,dueDate,emi:Number(cust.emiAmt||cust.emiAmount||0),isPaid,isOver,ldd,lf};});return <Mo title={`EMI Schedule — ${cust.customerName}`} sub={`${cust.acNo||cust.hpNumber} · ${cust.regNumber||"—"}`} onClose={onClose} width={780}><div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10,marginBottom:12}}><SC label="Total EMIs" value={total} color={C.blue}/><SC label="Paid" value={paid} color={C.green}/><SC label="Pending" value={Math.max(0,total-paid)} color={C.amber}/><SC label="Overdue" value={rows.filter(r=>r.isOver).length} color={C.red}/></div><TW><table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}><thead><tr>{[["Due No"],["Due Date"],["EMI","r"],["Received","r"],["Def Days","ct"],["Late Fine","r"],["Status","ct"]].map(([h,a])=><TH key={h} c={h} r={a==="r"} ct={a==="ct"}/>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={r.dueNo} className="tr" style={{background:i%2?C.str:C.white}}><TD c={r.dueNo} mn bold/><TD c={<span style={{color:r.isOver?C.red:r.isPaid?C.green:C.tx}}>{fmtD(r.dueDate)}</span>}/><TD c={fmtN(r.emi)} r mn/><TD c={r.isPaid?<span style={{color:C.green}}>{fmtN(r.emi)}</span>:"—"} r mn/><TD c={r.ldd>0?<Bdg c={`${r.ldd}d`} color="red"/>:"—"} ct/><TD c={r.lf>0?<span style={{color:C.red}}>{fmtN(r.lf)}</span>:"—"} r mn/><TD c={<Bdg c={r.isPaid?"Paid":r.isOver?"Overdue":"Pending"} color={r.isPaid?"green":r.isOver?"red":"amber"}/>} ct/></tr>)}</tbody></table></TW></Mo>;};
const ExpenseEntry=({expenses,onAdd,onDel})=>{const[f,setF]=useState({date:tod(),category:EXP_CATS[0],amount:"",desc:"",by:""});const s=k=>e=>setF(p=>({...p,[k]:e.target.value}));const add=()=>{if(!f.amount){alert("Enter amount.");return;}onAdd({...f,id:gid(),amount:Number(f.amount)});setF(p=>({...p,amount:"",desc:""}));};return <div><div style={{background:C.white,borderRadius:7,border:`1px solid ${C.bdr}`,padding:"12px 14px",marginBottom:12}}><p style={{fontWeight:700,fontSize:13,margin:"0 0 10px"}}>➕ New Expense</p><div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr 1fr",gap:"9px 12px",alignItems:"end"}}><Fd label="Date"><Inp v={f.date} on={s("date")} type="date"/></Fd><Fd label="Category"><Sel v={f.category} on={s("category")} opts={EXP_CATS}/></Fd><Fd label="Amount (₹)"><Inp v={f.amount} on={s("amount")} type="number" ph="0"/></Fd><Fd label="Description"><Inp v={f.desc} on={s("desc")} ph="Details"/></Fd><Fd label="By"><div style={{display:"flex",gap:5}}><Inp v={f.by} on={s("by")} ph="Staff"/><Bt c="Add" on={add}/></div></Fd></div></div><TW><table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}><thead><tr>{["Date","Category","Description","By","Amount",""].map(h=><TH key={h} c={h} r={h==="Amount"}/>)}</tr></thead><tbody>{[...(expenses||[])].reverse().map((e,i)=><tr key={e.id} className="tr" style={{background:i%2?C.str:C.white}}><TD c={fmtD(e.date)}/><TD c={e.category}/><TD c={e.desc||"—"}/><TD c={e.addedBy||e.by||"—"}/><TD c={<span style={{fontWeight:800,color:C.red,fontFamily:"'IBM Plex Mono',monospace"}}>{fmt(e.amount)}</span>} r/><TD c={<Bt c="🗑" on={()=>onDel(e.id)} v="danger" sm/>}/></tr>)}{!(expenses||[]).length&&<tr><td colSpan={6} style={{textAlign:"center",padding:24,color:C.txMt}}>No expenses yet.</td></tr>}</tbody></table></TW></div>;};
const CashBook=({customers,expenses})=>{const[date,setDate]=useState(tod()),[openBal,setOpenBal]=useState("0");const pays=useMemo(()=>customers.flatMap(c=>(c.payments||[]).filter(p=>p.date===date).map(p=>({...p,cust:c}))),[customers,date]);const exp=useMemo(()=>(expenses||[]).filter(e=>e.date===date),[expenses,date]);const rcpts=pays.reduce((s,p)=>s+Number(p.amount||0),0);const expts=exp.reduce((s,e)=>s+Number(e.amount||0),0);const closing=Number(openBal||0)+rcpts-expts;return <div><div style={{display:"flex",gap:10,marginBottom:12,alignItems:"center",flexWrap:"wrap"}}><Lb c="Date:"/><Inp v={date} on={e=>setDate(e.target.value)} type="date" sx={{width:160}}/><Lb c="Opening Balance:"/><Inp v={openBal} on={e=>setOpenBal(e.target.value)} type="number" sx={{width:120}}/><div style={{marginLeft:"auto",display:"flex",gap:9}}>{[["Opening",fmt(openBal),C.blue],["Receipts",fmt(rcpts),C.green],["Expenses",fmt(expts),C.red],["Closing",fmt(closing),C.amber]].map(([l,v,c])=><div key={l} style={{background:C.white,border:`1px solid ${C.bdr}`,borderRadius:6,padding:"7px 12px",textAlign:"center"}}><p style={{margin:0,fontSize:9,color:C.txMt,textTransform:"uppercase"}}>{l}</p><p style={{margin:"3px 0 0",fontSize:14,fontWeight:800,color:c,fontFamily:"'IBM Plex Mono',monospace"}}>{v}</p></div>)}</div></div><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>{[{bg:C.hdr,title:`💰 Receipts`,rows:pays,cols:[["Customer",p=>p.cust.customerName],["Receipt No",p=>p.rcptNo],["Mode",p=><Bdg c={p.mode} color="blue"/>],["Amount",p=><span style={{fontWeight:800,color:C.green,fontFamily:"'IBM Plex Mono',monospace"}}>{fmtN(p.amount)}</span>,true]],empty:"No receipts."},{bg:C.red,title:"💸 Expenses",rows:exp,cols:[["Category",e=>e.category],["Description",e=>e.desc||"—"],["Amount",e=><span style={{fontWeight:800,color:C.red,fontFamily:"'IBM Plex Mono',monospace"}}>{fmtN(e.amount)}</span>,true]],empty:"No expenses."}].map(({bg,title,rows,cols,empty})=><div key={title} style={{background:C.white,border:`1px solid ${C.bdr}`,borderRadius:7,overflow:"hidden"}}><div style={{background:bg,padding:"7px 12px"}}><span style={{color:"#fff",fontWeight:700,fontSize:12}}>{title}</span></div><table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}><thead><tr>{cols.map(([h,,r])=><TH key={h} c={h} r={!!r}/>)}</tr></thead><tbody>{rows.map((row,i)=><tr key={row.id} className="tr" style={{background:i%2?C.str:C.white}}>{cols.map(([h,fn,r])=><TD key={h} c={fn(row)} r={!!r}/>)}</tr>)}{!rows.length&&<tr><td colSpan={cols.length} style={{textAlign:"center",padding:18,color:C.txMt,fontSize:12}}>{empty}</td></tr>}</tbody></table></div>)}</div></div>;};
const TallyPage=()=><div style={{background:C.white,borderRadius:7,border:`1px solid ${C.bdr}`,padding:"15px 18px"}}><p style={{fontWeight:700,fontSize:14,margin:"0 0 4px"}}>📊 Tally Updation / Integration</p><p style={{fontSize:13,color:C.txMt,marginBottom:13}}>Transfer accounting entries to Tally ERP 9 / TallyPrime.</p><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"11px 16px",marginBottom:13}}><Fd label="Tally Server IP"><Inp ph="localhost"/></Fd><Fd label="Port"><Inp ph="9000"/></Fd><Fd label="Company Name in Tally"><Inp ph="Exact company name"/></Fd><Fd label="Financial Year"><Sel v="2026-2027" opts={FY}/></Fd></div><div style={{display:"flex",gap:10}}><Bt c="🔗 Test Connection" v="info"/><Bt c="📤 Export to Tally" v="success"/><Bt c="📋 View Log" v="secondary"/></div><div style={{background:"#FFF7ED",border:"1px solid #FED7AA",borderRadius:7,padding:"11px 14px",marginTop:13}}><p style={{fontSize:12,fontWeight:700,color:"#92400E",margin:"0 0 4px"}}>⚠ Note</p><p style={{fontSize:12,color:"#92400E",margin:0}}>Ensure Tally is open with Tally Gateway Server running on port 9000 before transfer.</p></div></div>;
const MstrPage=({title,items,onSave})=>{const[v,setV]=useState(""),[list,setList]=useState(items||[]);const add=()=>{if(!v.trim())return;const n=[...list,{id:gid(),name:v.trim()}];setList(n);onSave(n);setV("");};const del=id=>{const n=list.filter(x=>x.id!==id);setList(n);onSave(n);};return <div><div style={{display:"flex",gap:9,marginBottom:13}}><Inp v={v} on={e=>setV(e.target.value)} ph={`New ${title}...`} sx={{width:280}} onKeyDown={e=>e.key==="Enter"&&add()}/><Bt c={`+ Add`} on={add}/></div><div style={{display:"flex",flexWrap:"wrap",gap:8}}>{list.map(i=><div key={i.id} style={{background:C.white,border:`1px solid ${C.bdr}`,borderRadius:5,padding:"5px 11px",fontSize:12,display:"flex",alignItems:"center",gap:7,fontWeight:600}}>{i.name}<button onClick={()=>del(i.id)} style={{background:"none",border:"none",color:C.red,cursor:"pointer",fontSize:15,lineHeight:1}}>×</button></div>)}{!list.length&&<p style={{color:C.txMt,fontSize:12}}>No {title} entries. Add one above.</p>}</div></div>;};

/* ═══════════════════════════════════════════════════════
   ROOT APP
═══════════════════════════════════════════════════════ */
export default function App() {
  const [user,setUser]=useState(null),[page,setPage]=useState("dashboard");
  const [custs,setCusts]=useState([]),[expenses,setExp]=useState([]);
  const [users,setUsers]=useState(SEED_USERS),[settings,setSett]=useState(DEF_SETTINGS);
  const [logs,setLogs]=useState([]);
  const [mArea,setMA]=useState([]),[mModel,setMM]=useState([]),[mAgent,setMAg]=useState([]);
  const [loaded,setLoaded]=useState(false),[showCalc,setShowCalc]=useState(false);
  const [custModal,setCustModal]=useState(null),[duesModal,setDuesModal]=useState(null);
  const [rcptInit,setRcptInit]=useState(null),[stlInit,setStlInit]=useState(null),[histInit,setHistInit]=useState(null);

  useEffect(()=>{
    Promise.all([DB.get("pf4_c"),DB.get("pf4_e"),DB.get("pf4_u"),DB.get("pf4_s"),DB.get("pf4_l"),DB.get("pf4_ma"),DB.get("pf4_mm"),DB.get("pf4_mag")])
      .then(([c,e,u,s,l,ma,mm,mag])=>{
        if(c)setCusts(c);if(e)setExp(e);if(u)setUsers(u);if(s)setSett(s);
        if(l)setLogs(l);if(ma)setMA(ma);if(mm)setMM(mm);if(mag)setMAg(mag);setLoaded(true);
      });
  },[]);
  useEffect(()=>{if(loaded){DB.set("pf4_c",custs);}},[custs,loaded]);
  useEffect(()=>{if(loaded)DB.set("pf4_e",expenses);},[expenses,loaded]);
  useEffect(()=>{if(loaded)DB.set("pf4_u",users);},[users,loaded]);
  useEffect(()=>{if(loaded)DB.set("pf4_s",settings);},[settings,loaded]);
  useEffect(()=>{if(loaded)DB.set("pf4_l",logs);},[logs,loaded]);

  useEffect(()=>{
    const h=e=>{
      if(e.ctrlKey&&e.key==="F12"){e.preventDefault();setShowCalc(c=>!c);return;}
      if(e.ctrlKey&&e.key==="F11"){e.preventDefault();setPage("reloan");return;}
      if(e.ctrlKey)return;
      /* ── Keyboard Shortcuts (matching Express Finance System) ─────────
         F2  = Search Customer
         F4  = HP Ledger (Alter)
         F5  = HP Receipt Creation      ← confirmed by user
         F6  = Settlement Creation      ← confirmed by user
         F7  = HP Ledger (New)
         F8  = HP Party History         ← confirmed by user
         F9  = Voucher Entry
         F10 = Cash Book
         F11 = HL Payment
         Ctrl+F12 = Calculator
      ──────────────────────────────────────────────────────────────── */
      const map={
        F2:"rpt_search",
        F4:"hp_ledger",
        F5:"hp_receipt",
        F6:"settlement",
        F7:"hp_ledger",
        F8:"rpt_hist",
        F9:"voucher",
        F10:"acc_cash",
        F11:"hl_payment",
      };
      if(map[e.key]){e.preventDefault();setPage(map[e.key]);}
    };
    window.addEventListener("keydown",h);return()=>window.removeEventListener("keydown",h);
  },[]);

  const addLog=useCallback(entry=>{
    setLogs(prev=>[...prev.slice(-999),{...entry,id:gid(),ts:new Date().toISOString(),user:user?.name||"System"}]);
  },[user]);

  const saveCust=useCallback(c=>{
    setCusts(prev=>{const i=prev.findIndex(x=>x.id===c.id);if(i>=0){const n=[...prev];n[i]=c;return n;}return[...prev,c];});
    addLog({action:c.id?"EDIT":"ADD",entity:"Customer",entityId:c.id||"new",details:`${c.customerName} (${c.acNo||c.hpNumber})`});
    setCustModal(null);
  },[addLog]);
  const delCust=useCallback(id=>{const c=custs.find(x=>x.id===id);setCusts(prev=>prev.filter(x=>x.id!==id));addLog({action:"DELETE",entity:"Customer",entityId:id,details:`${c?.customerName}`});},[custs,addLog]);
  const updCust=useCallback(c=>setCusts(prev=>prev.map(x=>x.id===c.id?c:x)),[]);
  const nextAcNo=useMemo(()=>{const nums=custs.map(c=>parseInt((c.acNo||c.hpNumber||"").replace(/\D/g,""))||0);return String((nums.length?Math.max(...nums):0)+1);},[custs]);
  const openRcpt=useCallback(c=>{setRcptInit(c);setPage("hp_receipt");},[]);
  const openStl=useCallback(c=>{setStlInit(c);setPage("settlement");},[]);
  const openHist=useCallback(c=>{setHistInit(c);setPage("rpt_hist");},[]);
  const openEdit=useCallback(c=>{setCustModal(c);},[]);

  const getPage=()=>{
    if(page==="dashboard") return <Dashboard customers={custs} expenses={expenses} setPage={setPage}/>;
    if(page==="hp_ledger") return <HpLedger customers={custs} settings={settings} onAdd={acNo=>setCustModal({...emptyC(),acNo})} onEdit={setCustModal} onDel={delCust} onReceipt={openRcpt} onSettle={openStl} onHistory={openHist} onDues={c=>setDuesModal(c)}/>;
    if(page==="hp_receipt") return <HpReceipt customers={custs} onUpdate={updCust} settings={settings} addLog={addLog} user={user} initCust={rcptInit}/>;
    if(page==="settlement") return <Settlement customers={custs} onUpdate={updCust} addLog={addLog} initCust={stlInit}/>;
    if(page==="rpt_hist") return <HpPartyHistory customers={custs} initCust={histInit}/>;
    if(page==="rpt_search") return <CustomerSearch customers={custs} onNew={()=>{setCustModal({...emptyC(),acNo:nextAcNo});setPage("hp_ledger");}} onEdit={c=>{openEdit(c);setPage("hp_ledger");}} onReceipt={openRcpt} onSettle={openStl} onReloan={()=>{}} onHistory={openHist} setPage={setPage} settings={settings}/>;
    if(page==="voucher") return <VoucherEntry addLog={addLog} user={user}/>;
    if(page==="reloan") return <div style={{textAlign:"center",padding:"52px 0",background:C.white,borderRadius:7,border:`2px dashed ${C.bdr}`}}><p style={{fontSize:34,marginBottom:10}}>🔁</p><p style={{fontWeight:700,fontSize:14}}>Re-Loan Module</p><p style={{fontSize:12,color:C.txMt,marginTop:8}}>Re-finance existing customers with previous history & carry-forward balance. Use Customer Search → select customer.</p></div>;
    if(page==="documents") return <div style={{background:C.white,borderRadius:7,border:`1px solid ${C.bdr}`,padding:"15px 18px"}}><p style={{fontWeight:700,fontSize:14,margin:"0 0 13px"}}>📂 Document Management</p><div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:11}}>{"Aadhaar,PAN Card,RC Book,Insurance,Guarantor Proof,Customer Photo,Vehicle Photo,Address Proof".split(",").map(d=><div key={d} style={{border:`2px dashed ${C.bdr}`,borderRadius:7,padding:"18px 10px",textAlign:"center",cursor:"pointer",background:"#F5F8FC"}}><p style={{fontSize:24,margin:"0 0 5px"}}>📄</p><p style={{fontSize:11,fontWeight:600}}>{d}</p><p style={{fontSize:10,color:C.txMt}}>Click to upload</p></div>)}</div></div>;
    if(page==="hl_payment") return <div style={{textAlign:"center",padding:"52px 0",background:C.white,borderRadius:7,border:`2px dashed ${C.bdr}`}}><p style={{fontSize:34,marginBottom:10}}>🏦</p><p style={{fontWeight:700,fontSize:14}}>HL Payment</p><p style={{fontSize:12,color:C.txMt,marginTop:8}}>Hand Loan payment tracking module.</p></div>;
    if(page==="postdt") return <div style={{textAlign:"center",padding:"52px 0",background:C.white,borderRadius:7,border:`2px dashed ${C.bdr}`}}><p style={{fontSize:34,marginBottom:10}}>🗓</p><p style={{fontWeight:700,fontSize:14}}>Post-Dated Cheque</p></div>;
    if(page==="seizing") return <div style={{textAlign:"center",padding:"52px 0",background:C.white,borderRadius:7,border:`2px dashed ${C.bdr}`}}><p style={{fontSize:34,marginBottom:10}}>🔒</p><p style={{fontWeight:700,fontSize:14}}>Seizing Module</p><p style={{fontSize:12,color:C.txMt,marginTop:8}}>Track seized vehicles and repossession records.</p></div>;
    if(page==="mst_model") return <MstrPage title="Vehicle Model" items={mModel} onSave={setMM}/>;
    if(page==="mst_colour") return <MstrPage title="Colour" items={[]} onSave={()=>{}}/>;
    if(page==="mst_area") return <MstrPage title="Area" items={mArea} onSave={setMA}/>;
    if(page==="mst_broker") return <MstrPage title="Broker" items={[]} onSave={()=>{}}/>;
    if(page==="mst_agent") return <MstrPage title="Agent" items={mAgent} onSave={setMAg}/>;
    if(page==="mst_rto") return <MstrPage title="RTO" items={[]} onSave={()=>{}}/>;
    if(page==="mst_insurer") return <MstrPage title="Insurance Company" items={[]} onSave={()=>{}}/>;
    if(page==="mst_dealer") return <MstrPage title="Dealer" items={[]} onSave={()=>{}}/>;
    if(page==="mst_group") return <MstrPage title="Party Group" items={[]} onSave={()=>{}}/>;
    if(page==="mst_ledger") return <MstrPage title="Ledger Group" items={[]} onSave={()=>{}}/>;
    if(page==="rpt_due"||page==="rpt_demand"||page==="rpt_outstanding"||page==="rpt_due_analyze") return <DueRpt customers={custs}/>;
    if(page==="rpt_party"||page==="rpt_cust_hist"||page==="rpt_rcvd"||page==="rpt_interest") return <CollRpt customers={custs}/>;
    if(page==="rpt_collection") return <CollRpt customers={custs}/>;
    if(page==="rpt_pnl") return <PnLRpt customers={custs} expenses={expenses}/>;
    if(page==="acc_cash") return <CashBook customers={custs} expenses={expenses}/>;
    if(page==="acc_day") return <CollRpt customers={custs}/>;
    if(page==="acc_ledger") return <CustomerSearch customers={custs} onNew={()=>{}} onEdit={openEdit} onReceipt={openRcpt} onSettle={openStl} onReloan={()=>{}} onHistory={openHist} setPage={setPage} settings={settings}/>;
    if(page==="acc_expense") return <ExpenseEntry expenses={expenses} onAdd={e=>setExp(p=>[...p,e])} onDel={id=>setExp(p=>p.filter(x=>x.id!==id))}/>;
    if(page==="ft_setup"||page==="ft_voucher_setup") return <GenSetup settings={settings} onSave={s=>{setSett(s);addLog({action:"EDIT",entity:"Settings",entityId:"s",details:"Settings updated"});}}/>;
    if(page==="ft_sms"||page==="ft_autosms") return <GenSetup settings={settings} onSave={setSett}/>;
    if(page==="ft_users") return <UserMgmt users={users} onSave={setUsers}/>;
    if(page==="ft_history") return <AuditHist logs={logs}/>;
    if(page==="ft_tally") return <TallyPage/>;
    if(page==="ft_calc") return <div style={{textAlign:"center",padding:"40px 0",color:C.txMt,background:C.white,borderRadius:7}}><p style={{fontSize:38}}>🖩</p><p style={{fontWeight:700,fontSize:14}}>Built-in Calculator</p><p style={{fontSize:12,marginTop:8}}>Press <strong>Ctrl+F12</strong> anywhere to open the floating calculator.</p></div>;
    if(page==="ft_backup") return <BackupPage customers={custs} expenses={expenses} users={users} settings={settings} onRestore={d=>{if(d.customers)setCusts(p=>{const m=[...p];d.customers.forEach(c=>{if(!m.find(x=>x.id===c.id))m.push(c);});return m;});if(d.expenses)setExp(d.expenses);if(d.settings)setSett(d.settings);}}/>;
    return <Dashboard customers={custs} expenses={expenses} setPage={setPage}/>;
  };

  if(!loaded) return <div style={{display:"flex",alignItems:"center",justifyContent:"center",minHeight:"100vh",fontFamily:"'IBM Plex Sans',sans-serif",color:C.txMt,flexDirection:"column",gap:12}}><span style={{fontSize:32}}>🏦</span><span style={{fontSize:14,fontWeight:700}}>Loading {APP}…</span></div>;
  if(!user) return <Login onLogin={setUser} co={settings?.company}/>;

  return (
    <>
      <style>{GCS}</style>
      <div style={{display:"flex",height:"100vh",overflow:"hidden",background:C.bg,fontFamily:"'IBM Plex Sans',sans-serif"}}>
        <Sidebar page={page} setPage={p=>{setPage(p);if(p!=="hp_receipt")setRcptInit(null);if(p!=="settlement")setStlInit(null);if(p!=="rpt_hist")setHistInit(null);}} user={user} onLogout={()=>setUser(null)} onCalc={()=>setShowCalc(c=>!c)}/>
        <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
          <Topbar page={page} co={settings?.company} user={user} setPage={setPage}/>
          <div style={{flex:1,overflowY:"auto",padding:13}}>{getPage()}</div>
        </div>
      </div>
      {custModal&&<HpLedgerForm cust={custModal?.id?custModal:null} nextAcNo={custModal?.acNo||nextAcNo} onSave={saveCust} onClose={()=>setCustModal(null)} settings={settings}/>}
      {duesModal&&<DueSched cust={duesModal} onClose={()=>setDuesModal(null)}/>}
      {showCalc&&<Calc onClose={()=>setShowCalc(false)}/>}
    </>
  );
}