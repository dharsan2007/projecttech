import { useState, useEffect, useCallback, useMemo, useRef } from "react";

/* ═══════════════════════════════════════════════════════════════
   CONSTANTS
═══════════════════════════════════════════════════════════════ */
const APP = "ProjectFree", VER = "3.0 Pro";
const FY = ["2023-2024","2024-2025","2025-2026","2026-2027","2027-2028"];
const VEH_TYPES = ["Two Wheeler","Three Wheeler","Four Wheeler","Commercial","Tractor","Auto"];
const PAY_MODES = ["Cash","UPI","Bank Transfer","Cheque","NEFT","RTGS","DD"];
const ROLES = ["admin","manager","staff","agent"];
const EXP_CATS = ["Office Rent","Electricity","Staff Salary","Petrol","Stationery","Maintenance","Miscellaneous"];
const RELATIONS = ["Father","Husband","Brother","Sister","Friend","Colleague","Other"];
const SEED_USERS = [
  {id:"u1",username:"admin",password:"admin123",name:"Administrator",role:"admin",active:true},
  {id:"u2",username:"manager",password:"mgr123",name:"Branch Manager",role:"manager",active:true},
  {id:"u3",username:"staff",password:"staff123",name:"Finance Staff",role:"staff",active:true},
  {id:"u4",username:"agent",password:"agent123",name:"Collection Agent",role:"agent",active:true},
];
const DEF_SETTINGS = {
  company:{name:"Sri Selvavinayaga Auto Finance",address:"No. 12, Main Road",phone:"9876543210",email:"",city:"Madurai",fy:"2026-2027",branch:"Main Branch",hpPrefix:"A",state:"Tamil Nadu"},
  receiptPrefix:"RCP",nextRcptNo:178,latePerDay:2,smsApi:"",
  smsTpl:"Hi {name}, EMI of Rs.{emi} due on {date}. Pay now. -{company}",autoSms:false,
};

/* ═══════════════════════════════════════════════════════════════
   UTILS
═══════════════════════════════════════════════════════════════ */
const fmt = n => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(Number(n)||0);
const fmtN = (n,d=2) => new Intl.NumberFormat("en-IN",{maximumFractionDigits:d}).format(Number(n)||0);
const fmtD = d => {if(!d)return"—";try{return new Date(d).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});}catch{return"—";}};
const tod = () => new Date().toISOString().slice(0,10);
const gid = () => Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const ldays = due => {if(!due)return 0;const d=new Date(due);d.setHours(0,0,0,0);const n=new Date();n.setHours(0,0,0,0);return n>d?Math.floor((n-d)/86400000):0;};
const addM = (ds,m) => {if(!ds)return"";const d=new Date(ds);d.setMonth(d.getMonth()+m);return d.toISOString().slice(0,10);};

/* ═══════════════════════════════════════════════════════════════
   STORAGE
═══════════════════════════════════════════════════════════════ */
const DB = {
  async get(k){try{const r=await window.storage.get(k);return r?JSON.parse(r.value):null;}catch{return null;}},
  async set(k,v){try{await window.storage.set(k,JSON.stringify(v));}catch{}},
};

/* ═══════════════════════════════════════════════════════════════
   DESIGN — Express Finance System palette
   Dark navy sidebar, forest green header, aqua receipt background
═══════════════════════════════════════════════════════════════ */
const C = {
  /* sidebar */
  sb:"#09192F", sbH:"rgba(0,0,0,.28)", sbS:"rgba(255,255,255,.06)",
  sbT:"rgba(255,255,255,.6)", sbA:"rgba(255,200,0,.14)", sbAcc:"#FFD600",
  /* header — like Express Finance green bar */
  hdr:"#15381F", hdrT:"#7DDBA0", hdrS:"rgba(255,255,255,.35)",
  /* receipt background — aqua green from screenshot */
  rcBg:"#A8D5C8", rcBdr:"#2E8B57", rcHdr:"#2E7D52",
  /* app background */
  bg:"#E6ECF2", white:"#FFFFFF",
  /* borders & text */
  bdr:"#C5D2DB", tx:"#152535", txM:"#3A5168", txMt:"#637A8E",
  /* status colors */
  green:"#15803D", gLt:"#DCFCE7",
  red:"#B91C1C", rLt:"#FEE2E2",
  blue:"#1D4ED8", bLt:"#DBEAFE",
  amber:"#D97706", aLt:"#FEF3C7",
  purple:"#6D28D9", pLt:"#EDE9FE",
  /* table */
  str:"#F6F9FC", hov:"#EEF4FF",
};

/* ═══════════════════════════════════════════════════════════════
   GLOBAL CSS
═══════════════════════════════════════════════════════════════ */
const GCS = `
@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600&family=IBM+Plex+Sans:wght@400;500;600;700;800&display=swap');
*{box-sizing:border-box;margin:0;padding:0;}
body{font-family:'IBM Plex Sans',sans-serif;}
::-webkit-scrollbar{width:5px;height:5px;}
::-webkit-scrollbar-thumb{background:rgba(0,0,0,.2);border-radius:6px;}
.tr:hover td{background:${C.hov}!important;}
.nb:hover{background:rgba(255,255,255,.07)!important;color:rgba(255,255,255,.9)!important;}
.btn:hover{opacity:.85;}
@media print{.np{display:none!important;}}
`;

/* ═══════════════════════════════════════════════════════════════
   ATOMS
═══════════════════════════════════════════════════════════════ */
const I = ({v,on,type="text",ph,ro,rows,style:sx={}}) => {
  const base = {width:"100%",padding:"5px 8px",border:`1.5px solid ${C.bdr}`,borderRadius:4,fontSize:12,
    color:C.tx,background:ro?"#EEF3F7":C.white,outline:"none",fontFamily:"'IBM Plex Sans',sans-serif",...sx};
  return rows
    ? <textarea value={v||""} onChange={on} placeholder={ph} readOnly={ro} rows={rows} style={{...base,resize:"vertical"}}/>
    : <input value={v||""} onChange={on} type={type} placeholder={ph} readOnly={ro} style={base}/>;
};
const Sl = ({v,on,opts,sx={}}) => (
  <select value={v||""} onChange={on}
    style={{width:"100%",padding:"5px 8px",border:`1.5px solid ${C.bdr}`,borderRadius:4,fontSize:12,
      color:C.tx,background:C.white,outline:"none",fontFamily:"inherit",...sx}}>
    {opts.map(o=><option key={o.value??o} value={o.value??o}>{o.label??o}</option>)}
  </select>
);
const Lb = ({c}) => <label style={{display:"block",fontSize:10,fontWeight:600,color:C.txMt,marginBottom:3,
  textTransform:"uppercase",letterSpacing:".06em"}}>{c}</label>;
const Fd = ({label,children,span,mt}) => (
  <div style={{gridColumn:span?`span ${span}`:undefined,marginTop:mt}}>
    <Lb c={label}/>{children}
  </div>
);
const Bt = ({c,on,v="primary",sm,dis,sx={}}) => {
  const bg = {primary:C.amber,success:C.green,danger:C.red,info:C.blue,purple:C.purple,outline:"transparent",secondary:"#DEE6EE"}[v]||C.amber;
  const co = v==="outline"||v==="secondary"?C.tx:"#fff";
  return <button onClick={on} disabled={dis} className="btn"
    style={{border:v==="outline"?`1.5px solid ${C.bdr}`:"none",borderRadius:5,
      padding:sm?"4px 11px":"6px 14px",fontSize:sm?11:12,fontWeight:700,
      cursor:dis?"not-allowed":"pointer",background:dis?"#C5D2DB":bg,
      color:dis?"#8A9BAA":co,fontFamily:"inherit",whiteSpace:"nowrap",
      opacity:dis?.7:1,transition:"opacity .15s",...sx}}>{c}</button>;
};
const Bdg = ({c,color="gray"}) => {
  const m = {green:[C.gLt,"#065F46"],red:[C.rLt,"#991B1B"],amber:[C.aLt,"#92400E"],
    blue:[C.bLt,"#1E40AF"],purple:[C.pLt,"#4C1D95"],gray:["#F1F5F9",C.txM]};
  const [bg,tc] = m[color]||m.gray;
  return <span style={{display:"inline-block",padding:"2px 8px",borderRadius:10,fontSize:10,
    fontWeight:700,background:bg,color:tc,fontFamily:"'IBM Plex Mono',monospace"}}>{c}</span>;
};
const SB = ({t,icon}) => <div style={{fontSize:10,fontWeight:700,color:C.rcHdr,textTransform:"uppercase",
  letterSpacing:".1em",borderBottom:`2px solid ${C.rcHdr}`,paddingBottom:4,
  margin:"14px 0 10px",display:"flex",alignItems:"center",gap:6}}>{icon&&<span>{icon}</span>}{t}</div>;
const HR = () => <hr style={{border:"none",borderTop:`1px solid ${C.bdr}`,margin:"10px 0"}}/>;

/* Table helpers */
const TW = ({children}) => <div style={{overflowX:"auto",borderRadius:7,border:`1px solid ${C.bdr}`,background:C.white}}>{children}</div>;
const TH = ({c,r,ct}) => <th style={{padding:"7px 9px",background:"#E8EEF5",color:C.txM,fontWeight:700,fontSize:10,
  textTransform:"uppercase",letterSpacing:".05em",textAlign:r?"right":ct?"center":"left",
  borderBottom:`2px solid ${C.bdr}`,whiteSpace:"nowrap",fontFamily:"'IBM Plex Mono',monospace"}}>{c}</th>;
const TD = ({c,r,bold,col,sm,mn,ct}) => <td style={{padding:"7px 9px",borderBottom:"1px solid #EEF2F7",
  color:col||C.tx,textAlign:r?"right":ct?"center":"left",fontWeight:bold?700:400,
  fontSize:sm?10:12,verticalAlign:"middle",fontFamily:mn?"'IBM Plex Mono',monospace":"inherit"}}>{c}</td>;

/* Modal */
const Mo = ({title,sub,onClose,children,width=760,footer}) => (
  <div style={{position:"fixed",inset:0,background:"rgba(5,12,25,.6)",zIndex:400,
    display:"flex",alignItems:"center",justifyContent:"center",padding:14}}
    onClick={e=>e.target===e.currentTarget&&onClose()}>
    <div style={{background:C.white,borderRadius:10,width:"100%",maxWidth:width,maxHeight:"93vh",
      overflowY:"auto",boxShadow:"0 28px 80px rgba(0,0,0,.45)",display:"flex",flexDirection:"column"}}>
      <div style={{padding:"11px 18px",background:C.hdr,borderRadius:"10px 10px 0 0",
        display:"flex",justifyContent:"space-between",alignItems:"center",flexShrink:0}}>
        <div><div style={{color:"#fff",fontWeight:700,fontSize:14}}>{title}</div>
          {sub&&<div style={{color:C.hdrT,fontSize:11,marginTop:2}}>{sub}</div>}</div>
        <button onClick={onClose} style={{background:"none",border:"none",color:"rgba(255,255,255,.6)",fontSize:20,cursor:"pointer"}}>✕</button>
      </div>
      <div style={{padding:"16px 20px",overflowY:"auto",flex:1}}>{children}</div>
      {footer&&<div style={{padding:"10px 20px",borderTop:`1px solid ${C.bdr}`,display:"flex",gap:8,justifyContent:"flex-end",background:"#F4F7FA",borderRadius:"0 0 10px 10px",flexShrink:0}}>{footer}</div>}
    </div>
  </div>
);

/* Stat card */
const SC = ({label,value,sub,color,icon}) => (
  <div style={{background:C.white,borderRadius:8,border:`1px solid ${C.bdr}`,padding:"12px 15px",borderLeft:`4px solid ${color}`}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
      <div>
        <p style={{fontSize:9,fontWeight:600,textTransform:"uppercase",letterSpacing:".07em",color:C.txMt,margin:"0 0 4px"}}>{label}</p>
        <p style={{fontSize:20,fontWeight:800,color:C.tx,margin:"0 0 2px",fontFamily:"'IBM Plex Mono',monospace"}}>{value}</p>
        {sub&&<p style={{fontSize:10,color:C.txMt,margin:0}}>{sub}</p>}
      </div>
      {icon&&<span style={{fontSize:20,opacity:.45}}>{icon}</span>}
    </div>
  </div>
);

/* ═══════════════════════════════════════════════════════════════
   CALCULATOR — Ctrl+F12
═══════════════════════════════════════════════════════════════ */
const Calc = ({onClose}) => {
  const [disp,setDisp] = useState("0");
  const [prev,setPrev] = useState(null);
  const [op,setOp] = useState(null);
  const [fresh,setFresh] = useState(true);
  const [mem,setMem] = useState(0);
  const press = v => {
    if(v==="C"){setDisp("0");setPrev(null);setOp(null);setFresh(true);return;}
    if(v==="CE"){setDisp("0");setFresh(true);return;}
    if(v==="±"){setDisp(d=>String(-parseFloat(d)||0));return;}
    if(v==="%"){setDisp(d=>String(parseFloat(d)/100));return;}
    if(v==="M+"){setMem(m=>m+parseFloat(disp));return;}
    if(v==="MR"){setDisp(String(mem));setFresh(false);return;}
    if(v==="MC"){setMem(0);return;}
    if(["+","-","×","÷"].includes(v)){setPrev(parseFloat(disp));setOp(v);setFresh(true);return;}
    if(v==="="){
      if(prev===null||!op)return;
      const b=parseFloat(disp);
      const r=op==="+"?prev+b:op==="-"?prev-b:op==="×"?prev*b:b?prev/b:0;
      setDisp(String(parseFloat(r.toFixed(10))));setPrev(null);setOp(null);setFresh(true);return;
    }
    if(v==="."){if(fresh){setDisp("0.");setFresh(false);}else if(!disp.includes("."))setDisp(d=>d+".");return;}
    if(fresh){setDisp(v==="0"?"0":v);setFresh(false);}
    else setDisp(d=>d==="0"?v:d+v);
  };
  const rows=[["MC","MR","M+","CE"],["C","±","%","÷"],["7","8","9","×"],["4","5","6","-"],["1","2","3","+"],[["0",2],".",["=",1,1]]];
  return (
    <div style={{position:"fixed",bottom:72,right:18,zIndex:700,background:"#1A1A2E",borderRadius:18,
      padding:16,boxShadow:"0 24px 64px rgba(0,0,0,.6)",width:244,userSelect:"none",fontFamily:"'IBM Plex Mono',monospace"}}>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:8}}>
        <span style={{color:"#FFD600",fontWeight:700,fontSize:11}}>🖩 Calculator <span style={{color:"rgba(255,255,255,.3)",fontSize:9}}>Ctrl+F12</span></span>
        <button onClick={onClose} style={{background:"none",border:"none",color:"#777",cursor:"pointer",fontSize:16}}>✕</button>
      </div>
      <div style={{background:"#000",borderRadius:10,padding:"8px 12px",marginBottom:10}}>
        <div style={{color:"rgba(255,255,255,.3)",fontSize:10,minHeight:14,textAlign:"right"}}>
          {mem!==0&&<span>M:{fmtN(mem)} </span>}{prev!==null?`${fmtN(prev,6)} ${op}`:""}</div>
        <div style={{color:"#fff",fontSize:26,fontWeight:300,textAlign:"right",overflow:"hidden",textOverflow:"ellipsis"}}>{disp}</div>
      </div>
      {rows.map((row,ri)=>(
        <div key={ri} style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:5,marginBottom:5}}>
          {row.map((cell,ci)=>{
            const[label,span,isEq]=Array.isArray(cell)?cell:[cell,1,0];
            const isOp=["+","-","×","÷","="].includes(label);
            const isCl=["C","CE"].includes(label);
            const isMm=["MC","MR","M+"].includes(label);
            return <button key={ci} onClick={()=>press(label)}
              style={{gridColumn:`span ${span}`,padding:"12px 0",borderRadius:9,border:"none",cursor:"pointer",
                fontSize:14,fontWeight:600,
                background:isEq?"#FF9500":isOp?"#FF6B35":isCl?"#636366":isMm?"#2C2C3E":"#2C2C2E",
                color:isMm?"rgba(255,255,255,.45)":"#fff"}}>{label}</button>;
          })}
        </div>
      ))}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════
   LOGIN
═══════════════════════════════════════════════════════════════ */
const Login = ({onLogin,co}) => {
  const [u,setU]=useState(""), [pw,setPw]=useState(""), [err,setErr]=useState(""), [users,setUsr]=useState(SEED_USERS);
  useEffect(()=>{DB.get("pf_usr").then(d=>d&&setUsr(d));}, []);
  const go = () => {
    const usr = users.find(x=>x.username===u&&x.password===pw&&x.active);
    if(usr){setErr("");onLogin(usr);}else setErr("Invalid username or password.");
  };
  return (
    <div style={{minHeight:"100vh",background:`linear-gradient(145deg,${C.sb} 0%,#0F2744 55%,#081E12 100%)`,
      display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'IBM Plex Sans',sans-serif"}}>
      <div style={{width:400}}>
        <div style={{textAlign:"center",marginBottom:26}}>
          <div style={{width:62,height:62,background:C.amber,borderRadius:15,display:"flex",
            alignItems:"center",justifyContent:"center",margin:"0 auto 13px",fontSize:26,
            boxShadow:`0 8px 28px ${C.amber}55`}}>🏦</div>
          <h1 style={{color:"#fff",margin:0,fontSize:25,fontWeight:800,letterSpacing:"-.4px"}}>{APP}</h1>
          <p style={{color:C.hdrT,marginTop:5,fontSize:12}}>{co?.name||"Vehicle Finance Management System"}</p>
          {co?.city&&<p style={{color:C.hdrS,fontSize:11,marginTop:2}}>{co.city} · {co.branch||"Main Branch"}</p>}
        </div>
        <div style={{background:C.white,borderRadius:14,padding:"26px 30px",boxShadow:"0 24px 70px rgba(0,0,0,.45)"}}>
          <h2 style={{margin:"0 0 18px",fontSize:15,fontWeight:700}}>Finance Office Login</h2>
          {err&&<div style={{background:C.rLt,color:"#991B1B",padding:"8px 12px",borderRadius:6,fontSize:12,marginBottom:12,fontWeight:600}}>⚠ {err}</div>}
          <Lb c="Username"/><I v={u} on={e=>setU(e.target.value)} ph="Enter username" sx={{marginBottom:11}}/>
          <Lb c="Password"/><I v={pw} on={e=>setPw(e.target.value)} type="password" ph="Enter password" sx={{marginBottom:18}}/>
          <Bt c="Sign In →" on={go} sx={{width:"100%",padding:"10px",fontSize:14}}/>
          <div style={{marginTop:13,background:"#F4F7FA",borderRadius:8,padding:"10px 12px"}}>
            <p style={{fontSize:9,color:C.txMt,margin:"0 0 4px",fontWeight:700,textTransform:"uppercase",letterSpacing:".07em"}}>Default Credentials</p>
            {SEED_USERS.map(u=><p key={u.id} style={{fontSize:10,color:C.txM,margin:"1px 0",fontFamily:"'IBM Plex Mono',monospace"}}>{u.username}/{u.password} <span style={{color:C.txMt}}>({u.role})</span></p>)}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════
   SIDEBAR — matches Optech/Express Finance layout
═══════════════════════════════════════════════════════════════ */
const NAV_TREE = [
  {key:"entry",icon:"📋",label:"Entry",items:[
    {id:"hp_ledger",label:"Hp Ledger",shortcut:"F7"},
    {id:"hp_receipt",label:"Hp Receipt",shortcut:""},
    {id:"hl_payment",label:"HL Payment",shortcut:""},
    {id:"settlement",label:"Settlement",shortcut:"F6"},
    {id:"reloan",label:"Re-Loan",shortcut:""},
    {id:"documents",label:"Documents",shortcut:""},
    {id:"voucher",label:"Voucher",shortcut:""},
    {id:"postdt",label:"PostDt Cheque",shortcut:""},
    {id:"cheque_ret",label:"Cheque Return",shortcut:""},
  ]},
  {key:"master",icon:"🗂",label:"Master",items:[
    {id:"mst_model",label:"Model",shortcut:""},
    {id:"mst_area",label:"Area",shortcut:""},
    {id:"mst_broker",label:"Broker",shortcut:""},
    {id:"mst_agent",label:"Agent",shortcut:""},
    {id:"mst_rto",label:"RTO",shortcut:""},
    {id:"mst_insurer",label:"Insur Company",shortcut:""},
    {id:"mst_dealer",label:"Dealer",shortcut:""},
  ]},
  {key:"report",icon:"📊",label:"Report",items:[
    {id:"rpt_due",label:"Current Due List",shortcut:""},
    {id:"rpt_party",label:"Party Summary",shortcut:""},
    {id:"rpt_cust_hist",label:"Cust History",shortcut:"F8"},
    {id:"rpt_demand",label:"Demand Statement",shortcut:""},
    {id:"rpt_collection",label:"Hp And Collection",shortcut:""},
    {id:"rpt_outstanding",label:"Outstanding",shortcut:""},
    {id:"rpt_pnl",label:"P & L Report",shortcut:""},
    {id:"rpt_search",label:"Search Customer",shortcut:"F2"},
  ]},
  {key:"accounts",icon:"📒",label:"Accounts",items:[
    {id:"acc_cash",label:"Cash Book",shortcut:"F10"},
    {id:"acc_day",label:"Day Book",shortcut:""},
    {id:"acc_ledger",label:"Ledger",shortcut:""},
    {id:"acc_expense",label:"Expense Entry",shortcut:""},
  ]},
  {key:"features",icon:"⚙️",label:"Features",items:[
    {id:"ft_setup",label:"General Setup",shortcut:""},
    {id:"ft_voucher_setup",label:"Voucher Setup",shortcut:""},
    {id:"ft_sms",label:"SMS Setting",shortcut:""},
    {id:"ft_autosms",label:"Auto SMS",shortcut:""},
    {id:"ft_users",label:"User",shortcut:""},
    {id:"ft_history",label:"History",shortcut:""},
    {id:"hp_party_history",label:"HP Party History",shortcut:"F8"},
    {id:"ft_tally",label:"Tally Updation",shortcut:""},
    {id:"ft_calc",label:"Calculator",shortcut:"Ctrl+F12"},
    {id:"ft_backup",label:"Backup & Restore",shortcut:""},
  ]},
  {key:"company",icon:"🏢",label:"Company",items:[
    {id:"ft_setup",label:"Company Setup",shortcut:"F3"},
  ]},
];
const ALL_PAGES = Object.fromEntries(NAV_TREE.flatMap(s=>s.items.map(i=>[i.id,i.label])));

const Sidebar = ({page,setPage,user,onLogout,onCalc}) => {
  const [open,setOpen] = useState({entry:true,master:false,report:false,accounts:false,features:false,company:false});
  const tog = k => setOpen(o=>({...o,[k]:!o[k]}));
  const can = id => {
    if(["admin","manager"].includes(user.role)) return true;
    if(user.role==="agent") return ["hp_receipt","hp_ledger","rpt_search","rpt_due"].includes(id);
    return !["ft_users","ft_backup","ft_tally"].includes(id);
  };
  return (
    <aside style={{width:212,background:C.sb,display:"flex",flexDirection:"column",flexShrink:0,overflowY:"auto",boxShadow:"4px 0 18px rgba(0,0,0,.4)"}}>
      {/* Header */}
      <div style={{padding:"13px 14px 9px",background:C.sbH,borderBottom:`1px solid ${C.sbS}`}}>
        <p style={{color:C.sbAcc,fontWeight:800,fontSize:16,margin:0,letterSpacing:"-.3px",fontFamily:"'IBM Plex Mono',monospace"}}>{APP}</p>
        <p style={{color:C.hdrS,fontSize:9,margin:"2px 0 0",textTransform:"uppercase",letterSpacing:".12em"}}>{VER}</p>
      </div>
      {/* Dashboard link */}
      <button onClick={()=>setPage("dashboard")} className="nb"
        style={{display:"flex",alignItems:"center",gap:8,width:"100%",border:"none",cursor:"pointer",
          padding:"8px 14px",fontSize:12,fontWeight:700,
          background:page==="dashboard"?C.sbA:"transparent",
          color:page==="dashboard"?C.sbAcc:C.sbT,
          borderLeft:page==="dashboard"?`3px solid ${C.sbAcc}`:"3px solid transparent"}}>
        🏠 Dashboard
      </button>
      {/* Nav sections */}
      <div style={{flex:1}}>
        {NAV_TREE.map(sec=>(
          <div key={sec.key}>
            <button onClick={()=>tog(sec.key)} className="nb"
              style={{display:"flex",alignItems:"center",justifyContent:"space-between",width:"100%",
                border:"none",background:open[sec.key]?C.sbS:"transparent",color:C.sbT,
                padding:"8px 14px",fontSize:12,fontWeight:700,cursor:"pointer"}}>
              <span>{sec.icon} {sec.label}</span>
              <span style={{fontSize:9,opacity:.5}}>{open[sec.key]?"▼":"▶"}</span>
            </button>
            {open[sec.key]&&(
              <div style={{background:"rgba(0,0,0,.15)"}}>
                {sec.items.filter(i=>can(i.id)).map(item=>(
                  <button key={item.id} onClick={()=>setPage(item.id)} className="nb"
                    style={{display:"flex",alignItems:"center",justifyContent:"space-between",width:"100%",
                      border:"none",cursor:"pointer",padding:"6px 12px 6px 26px",fontSize:11,textAlign:"left",
                      background:page===item.id?C.sbA:"transparent",
                      color:page===item.id?C.sbAcc:C.sbT,
                      fontWeight:page===item.id?700:400,
                      borderLeft:page===item.id?`3px solid ${C.sbAcc}`:"3px solid transparent"}}>
                    <span>{item.label}</span>
                    {item.shortcut&&<span style={{fontSize:9,opacity:.35,fontFamily:"'IBM Plex Mono',monospace"}}>{item.shortcut}</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      {/* Footer */}
      <div style={{padding:"10px 12px",borderTop:`1px solid ${C.sbS}`}}>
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

/* ═══════════════════════════════════════════════════════════════
   TOPBAR  — green header like Express Finance System
═══════════════════════════════════════════════════════════════ */
const Topbar = ({page,co,user}) => (
  <header style={{background:C.hdr,padding:"0 16px",height:44,display:"flex",alignItems:"center",
    justifyContent:"space-between",flexShrink:0,boxShadow:"0 2px 10px rgba(0,0,0,.3)"}}>
    <div style={{display:"flex",alignItems:"center",gap:10}}>
      <span style={{color:"#fff",fontWeight:700,fontSize:13}}>{co?.name||APP}</span>
      {co?.branch&&<span style={{color:C.hdrS,fontSize:11,padding:"2px 8px",background:"rgba(255,255,255,.1)",borderRadius:4}}>{co.branch}</span>}
      <span style={{color:C.hdrS,fontSize:11,marginLeft:4}}>&rsaquo; {ALL_PAGES[page]||page==="dashboard"?"Main Dashboard":page}</span>
    </div>
    <div style={{display:"flex",alignItems:"center",gap:12}}>
      <span style={{color:C.hdrS,fontSize:10,fontFamily:"'IBM Plex Mono',monospace"}}>{new Date().toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"})}</span>
      <span style={{color:C.hdrT,fontSize:11,fontWeight:600}}>{user.name}</span>
      <Bdg c={user.role} color={user.role==="admin"?"red":user.role==="manager"?"amber":user.role==="agent"?"blue":"green"}/>
    </div>
  </header>
);

/* ═══════════════════════════════════════════════════════════════
   DASHBOARD
═══════════════════════════════════════════════════════════════ */
const Dashboard = ({customers,expenses,setPage}) => {
  const now=new Date();now.setHours(0,0,0,0);
  const td=tod();
  const act=customers.filter(c=>c.status==="active");
  const allPay=customers.flatMap(c=>(c.payments||[]).map(p=>({...p,cN:c.customerName,hp:c.hpNumber})));
  const todPay=allPay.filter(p=>p.date===td);
  const todAmt=todPay.reduce((s,p)=>s+Number(p.amount||0),0);
  const port=customers.reduce((s,c)=>s+Number(c.loanAmount||0),0);
  const coll=allPay.reduce((s,p)=>s+Number(p.amount||0),0);
  const over=act.filter(c=>c.nextDueDate&&new Date(c.nextDueDate)<now);
  const mo=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}`;
  const moAmt=allPay.filter(p=>p.date?.startsWith(mo)).reduce((s,p)=>s+Number(p.amount||0),0);
  const exAmt=(expenses||[]).reduce((s,e)=>s+Number(e.amount||0),0);
  const recPay=[...allPay].sort((a,b)=>(b.date||"").localeCompare(a.date||"")).slice(0,8);
  return (
    <div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:11,marginBottom:12}}>
        <SC label="Active Loans" value={act.length} sub={`${customers.length} total`} color={C.blue} icon="📑"/>
        <SC label="Portfolio" value={fmt(port)} sub="Disbursed" color="#7C3AED" icon="💼"/>
        <SC label="Total Collected" value={fmt(coll)} sub="All time" color={C.green} icon="💰"/>
        <SC label="Overdue" value={over.length} sub="Accounts" color={C.red} icon="⚠️"/>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:11,marginBottom:14}}>
        <SC label="Today Collection" value={fmt(todAmt)} sub={`${todPay.length} receipts`} color={C.amber} icon="📅"/>
        <SC label="This Month" value={fmt(moAmt)} sub="Collection" color="#0891B2" icon="📆"/>
        <SC label="Total Expenses" value={fmt(exAmt)} sub="All time" color="#9D174D" icon="💸"/>
        <SC label="Net Revenue" value={fmt(coll-exAmt)} sub="Collected − Expenses" color={coll-exAmt>=0?C.green:C.red} icon="📈"/>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:13}}>
        <div style={{background:C.white,borderRadius:8,border:`1px solid ${C.bdr}`,padding:"13px 15px"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:9}}>
            <span style={{fontSize:12,fontWeight:700}}>🔴 Overdue Accounts</span>
            <Bt c="View All" on={()=>setPage("rpt_due")} v="secondary" sm/>
          </div>
          {over.slice(0,7).map(c=>{const ld=ldays(c.nextDueDate);return(
            <div key={c.id} style={{display:"flex",justifyContent:"space-between",padding:"7px 0",borderBottom:"1px solid #EEF2F7"}}>
              <div><p style={{margin:0,fontWeight:700,fontSize:12}}>{c.customerName}</p>
                <p style={{margin:0,fontSize:10,color:C.txMt,fontFamily:"'IBM Plex Mono',monospace"}}>{c.hpNumber} · {c.regNumber||"—"}</p></div>
              <div style={{textAlign:"right"}}>
                <Bdg c={`${ld}d late`} color="red"/>
                <p style={{margin:"3px 0 0",fontSize:11,fontWeight:800,color:C.red,fontFamily:"'IBM Plex Mono',monospace"}}>{fmt(Number(c.emiAmount||0)+ld*Number(c.latePerDay||0))}</p>
              </div>
            </div>);})}
          {!over.length&&<p style={{color:C.txMt,fontSize:12,textAlign:"center",padding:"18px 0"}}>✅ No overdue accounts</p>}
        </div>
        <div style={{background:C.white,borderRadius:8,border:`1px solid ${C.bdr}`,padding:"13px 15px"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:9}}>
            <span style={{fontSize:12,fontWeight:700}}>💳 Recent Receipts</span>
            <Bt c="View All" on={()=>setPage("rpt_collection")} v="secondary" sm/>
          </div>
          {recPay.map(p=>(
            <div key={p.id} style={{display:"flex",justifyContent:"space-between",padding:"7px 0",borderBottom:"1px solid #EEF2F7"}}>
              <div><p style={{margin:0,fontWeight:700,fontSize:12}}>{p.cN}</p>
                <p style={{margin:0,fontSize:10,color:C.txMt,fontFamily:"'IBM Plex Mono',monospace"}}>{p.rcptNo} · {fmtD(p.date)} · {p.mode}</p></div>
              <span style={{fontWeight:800,color:C.green,fontSize:13,fontFamily:"'IBM Plex Mono',monospace"}}>{fmt(p.amount)}</span>
            </div>
          ))}
          {!recPay.length&&<p style={{color:C.txMt,fontSize:12,textAlign:"center",padding:"18px 0"}}>No payments yet.</p>}
        </div>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════
   CUSTOMER FORM
═══════════════════════════════════════════════════════════════ */
const emptyC = () => ({
  id:"",hpNumber:"",loanNumber:"",customerName:"",fatherName:"",mobile:"",altMobile:"",
  address:"",area:"",city:"",aadhaar:"",pan:"",
  regNumber:"",vehicleType:"",vehicleModel:"",company:"",engineNumber:"",chassisNumber:"",
  loanDate:tod(),loanAmount:"",emiAmount:"",interest:"18",nextDueDate:"",installments:"12",
  financialYear:"2026-2027",latePerDay:"2",insExpiryDate:"",
  guarantorName:"",guarantorMobile:"",guarantorAddress:"",guarantorRelation:"",
  aadhaarV:false,panV:false,rcV:false,addrV:false,insV:false,
  status:"active",payments:[],dues:[],createdAt:new Date().toISOString(),
});

const CustForm = ({cust,onSave,onClose,nextHp}) => {
  const [f,setF] = useState(cust?{...cust}:{...emptyC(),hpNumber:nextHp});
  const s = k => e => { const v=e.target.type==="checkbox"?e.target.checked:e.target.value; setF(p=>({...p,[k]:v})); };
  const Ck = ({k,label}) => (
    <label style={{display:"flex",alignItems:"center",gap:6,fontSize:11,cursor:"pointer",whiteSpace:"nowrap"}}>
      <input type="checkbox" checked={!!f[k]} onChange={s(k)} style={{accentColor:C.amber,width:14,height:14}}/>
      {label}
    </label>
  );
  const save = () => {
    if(!f.hpNumber||!f.customerName||!f.mobile){alert("HP No, Customer Name & Mobile required.");return;}
    onSave({...f,id:f.id||gid(),updatedAt:new Date().toISOString()});
  };
  return (
    <Mo title={(cust?"Edit":"New Customer")+" — HP Entry"} sub={f.hpNumber} onClose={onClose} width={880}
      footer={<><Bt c="Cancel" on={onClose} v="outline"/><Bt c="💾 Save Customer File" on={save}/></>}>
      <SB t="Loan Identification" icon="🔑"/>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:"9px 15px"}}>
        <Fd label="HP Number *"><I v={f.hpNumber} on={s("hpNumber")} ph="A001"/></Fd>
        <Fd label="Loan Number"><I v={f.loanNumber} on={s("loanNumber")} ph="L001"/></Fd>
        <Fd label="Financial Year"><Sl v={f.financialYear} on={s("financialYear")} opts={FY}/></Fd>
        <Fd label="Status"><Sl v={f.status} on={s("status")} opts={["active","closed","defaulted","seized"]}/></Fd>
      </div>
      <SB t="Customer Details" icon="👤"/>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"9px 15px"}}>
        <Fd label="Customer Name *"><I v={f.customerName} on={s("customerName")} ph="Full name"/></Fd>
        <Fd label="Father / Husband Name"><I v={f.fatherName} on={s("fatherName")} ph="Name"/></Fd>
        <Fd label="Mobile Number *"><I v={f.mobile} on={s("mobile")} ph="10-digit"/></Fd>
        <Fd label="Alternate Number"><I v={f.altMobile} on={s("altMobile")} ph="Alt. mobile"/></Fd>
        <Fd label="Area"><I v={f.area} on={s("area")} ph="Area"/></Fd>
        <Fd label="City"><I v={f.city} on={s("city")} ph="City"/></Fd>
        <Fd label="Aadhaar Number"><I v={f.aadhaar} on={s("aadhaar")} ph="12-digit Aadhaar"/></Fd>
        <Fd label="PAN Number"><I v={f.pan} on={s("pan")} ph="ABCDE1234F"/></Fd>
        <Fd label="Address" span="3"><I v={f.address} on={s("address")} ph="Full address" rows={2}/></Fd>
      </div>
      <div style={{display:"flex",gap:18,marginTop:9,flexWrap:"wrap"}}>
        <Ck k="aadhaarV" label="✅ Aadhaar"/><Ck k="panV" label="✅ PAN"/>
        <Ck k="rcV" label="✅ RC Book"/><Ck k="addrV" label="✅ Address Proof"/><Ck k="insV" label="✅ Insurance"/>
      </div>
      <SB t="Vehicle Details" icon="🚗"/>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"9px 15px"}}>
        <Fd label="Registration Number"><I v={f.regNumber} on={s("regNumber")} ph="TN 39 XX 0000"/></Fd>
        <Fd label="Vehicle Type"><Sl v={f.vehicleType} on={s("vehicleType")} opts={["—",...VEH_TYPES]}/></Fd>
        <Fd label="Vehicle Model"><I v={f.vehicleModel} on={s("vehicleModel")} ph="e.g. Bajaj Pulsar 150"/></Fd>
        <Fd label="Company"><I v={f.company} on={s("company")} ph="e.g. Bajaj"/></Fd>
        <Fd label="Engine Number"><I v={f.engineNumber} on={s("engineNumber")} ph="Engine No."/></Fd>
        <Fd label="Chassis Number"><I v={f.chassisNumber} on={s("chassisNumber")} ph="Chassis No."/></Fd>
      </div>
      <SB t="Finance / Loan Details" icon="💰"/>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:"9px 15px"}}>
        <Fd label="Loan Date"><I v={f.loanDate} on={s("loanDate")} type="date"/></Fd>
        <Fd label="Loan Amount (₹)"><I v={f.loanAmount} on={s("loanAmount")} type="number" ph="0"/></Fd>
        <Fd label="EMI Amount (₹)"><I v={f.emiAmount} on={s("emiAmount")} type="number" ph="0"/></Fd>
        <Fd label="Interest (% p.a.)"><I v={f.interest} on={s("interest")} type="number" ph="18"/></Fd>
        <Fd label="Next Due Date"><I v={f.nextDueDate} on={s("nextDueDate")} type="date"/></Fd>
        <Fd label="Installments"><I v={f.installments} on={s("installments")} type="number" ph="12"/></Fd>
        <Fd label="Late Charge/Day (₹)"><I v={f.latePerDay} on={s("latePerDay")} type="number" ph="2"/></Fd>
        <Fd label="Ins. Expiry Date"><I v={f.insExpiryDate} on={s("insExpiryDate")} type="date"/></Fd>
      </div>
      <SB t="Guarantor Details" icon="🤝"/>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:"9px 15px"}}>
        <Fd label="Guarantor Name"><I v={f.guarantorName} on={s("guarantorName")} ph="Full name"/></Fd>
        <Fd label="Mobile"><I v={f.guarantorMobile} on={s("guarantorMobile")} ph="Mobile"/></Fd>
        <Fd label="Relation"><Sl v={f.guarantorRelation} on={s("guarantorRelation")} opts={["—",...RELATIONS]}/></Fd>
        <Fd label="Address"><I v={f.guarantorAddress} on={s("guarantorAddress")} ph="Address"/></Fd>
      </div>
    </Mo>
  );
};

/* ═══════════════════════════════════════════════════════════════
   HP LEDGER LIST
═══════════════════════════════════════════════════════════════ */
const HpLedger = ({customers,onAdd,onEdit,onDel,onReceipt,onDues,settings}) => {
  const [q,setQ]=useState(""),[fy,setFy]=useState("all"),[st,setSt]=useState("all");
  const rows = useMemo(()=>customers.filter(c=>{
    const sq=q.toLowerCase();
    return(!sq||[c.customerName,c.hpNumber,c.loanNumber,c.mobile,c.regNumber,c.vehicleModel,c.guarantorName,c.area].some(v=>v?.toLowerCase().includes(sq)))
      &&(fy==="all"||c.financialYear===fy)&&(st==="all"||c.status===st);
  }),[customers,q,fy,st]);
  const nextHp = useMemo(()=>{
    const nums=customers.map(c=>parseInt((c.hpNumber||"").replace(/\D/g,""))||0);
    return(settings?.company?.hpPrefix||"A")+String((nums.length?Math.max(...nums):0)+1).padStart(3,"0");
  },[customers,settings]);
  return (
    <div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:11}}>
        <span style={{fontSize:12,color:C.txMt}}>{rows.length} / {customers.length} records</span>
        <Bt c="+ New HP Entry" on={()=>onAdd(nextHp)}/>
      </div>
      <div style={{background:C.white,borderRadius:8,border:`1px solid ${C.bdr}`,padding:"11px 15px",marginBottom:11}}>
        <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
          <I v={q} on={e=>setQ(e.target.value)} ph="🔍  Name, HP No, Mobile, Reg No, Vehicle, Area..." sx={{width:340}}/>
          <Sl v={fy} on={e=>setFy(e.target.value)} opts={[{value:"all",label:"All Years"},...FY.map(y=>({value:y,label:y}))]} sx={{width:130}}/>
          <Sl v={st} on={e=>setSt(e.target.value)} opts={[{value:"all",label:"All Status"},{value:"active",label:"Active"},{value:"closed",label:"Closed"},{value:"defaulted",label:"Defaulted"},{value:"seized",label:"Seized"}]} sx={{width:120}}/>
        </div>
      </div>
      <TW>
        <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
          <thead><tr>
            {[["HP No"],["Customer"],["Mobile"],["Reg No / Vehicle"],["Loan Amt","r"],["EMI","r"],["Due Date"],["Late","ct"],["Status","ct"],["Actions"]].map(([h,align])=>(
              <TH key={h} c={h} r={align==="r"} ct={align==="ct"}/>
            ))}
          </tr></thead>
          <tbody>
            {!rows.length&&<tr><td colSpan={10} style={{textAlign:"center",padding:36,color:C.txMt}}>No records found.</td></tr>}
            {rows.map((c,i)=>{
              const ld=ldays(c.nextDueDate);
              return <tr key={c.id} className="tr" style={{background:i%2?C.str:C.white}}>
                <TD c={<span style={{fontWeight:800,color:C.amber,fontFamily:"'IBM Plex Mono',monospace"}}>{c.hpNumber}</span>}/>
                <TD c={<><p style={{margin:0,fontWeight:700}}>{c.customerName}</p><p style={{margin:0,fontSize:10,color:C.txMt}}>{c.fatherName}</p></>}/>
                <TD c={c.mobile} mn/>
                <TD c={<><p style={{margin:0,fontWeight:600}}>{c.regNumber||"—"}</p><p style={{margin:0,fontSize:10,color:C.txMt}}>{c.vehicleModel}</p></>}/>
                <TD c={fmtN(c.loanAmount)} r bold mn/>
                <TD c={fmtN(c.emiAmount)} r mn/>
                <TD c={<span style={{color:ld>0?C.red:C.tx}}>{fmtD(c.nextDueDate)}</span>}/>
                <TD c={ld>0?<Bdg c={`${ld}d`} color="red"/>:<Bdg c="OK" color="green"/>} ct/>
                <TD c={<Bdg c={c.status} color={c.status==="active"?"green":c.status==="closed"?"":"red"}/>} ct/>
                <TD c={<div style={{display:"flex",gap:4}}>
                  <Bt c="Receipt" on={()=>onReceipt(c)} v="primary" sm/>
                  <Bt c="Dues" on={()=>onDues(c)} v="info" sm/>
                  <Bt c="✏" on={()=>onEdit(c)} v="secondary" sm/>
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

/* ═══════════════════════════════════════════════════════════════
   DUE SCHEDULE MODAL
═══════════════════════════════════════════════════════════════ */
const DueSched = ({cust,onClose}) => {
  const paid=(cust.payments||[]).length;
  const total=Number(cust.installments||12);
  const rows=Array.from({length:total},(_,i)=>{
    const dueDate=addM(cust.nextDueDate||cust.loanDate,i);
    const isPaid=i<paid;const isOver=!isPaid&&dueDate&&new Date(dueDate)<new Date();
    const ld=isOver?ldays(dueDate):0;
    const lf=ld*Number(cust.latePerDay||0);
    return {dueNo:i+1,dueDate,emi:Number(cust.emiAmount||0),isPaid,isOver,ld,lf};
  });
  return (
    <Mo title={`EMI Schedule — ${cust.customerName}`} sub={`${cust.hpNumber} · ${cust.regNumber||"—"}`} onClose={onClose} width={820}>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10,marginBottom:13}}>
        <SC label="Total EMIs" value={total} color={C.blue}/>
        <SC label="Paid" value={paid} color={C.green}/>
        <SC label="Pending" value={Math.max(0,total-paid)} color={C.amber}/>
        <SC label="Overdue Count" value={rows.filter(r=>r.isOver).length} color={C.red}/>
      </div>
      <TW>
        <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
          <thead><tr>
            {[["Due No"],["Due Date"],["EMI Amt","r"],["Received","r"],["Def Days","ct"],["Late Fine","r"],["Status","ct"]].map(([h,align])=>(
              <TH key={h} c={h} r={align==="r"} ct={align==="ct"}/>
            ))}
          </tr></thead>
          <tbody>{rows.map((r,i)=><tr key={r.dueNo} className="tr" style={{background:i%2?C.str:C.white}}>
            <TD c={r.dueNo} mn bold/>
            <TD c={<span style={{color:r.isOver?C.red:r.isPaid?C.green:C.tx}}>{fmtD(r.dueDate)}</span>}/>
            <TD c={fmtN(r.emi)} r mn/>
            <TD c={r.isPaid?<span style={{color:C.green}}>{fmtN(r.emi)}</span>:"—"} r mn/>
            <TD c={r.ld>0?<Bdg c={`${r.ld}d`} color="red"/>:"—"} ct/>
            <TD c={r.lf>0?<span style={{color:C.red}}>{fmtN(r.lf)}</span>:"—"} r mn/>
            <TD c={<Bdg c={r.isPaid?"Paid":r.isOver?"Overdue":"Pending"} color={r.isPaid?"green":r.isOver?"red":"amber"}/>} ct/>
          </tr>)}</tbody>
        </table>
      </TW>
    </Mo>
  );
};

/* ═══════════════════════════════════════════════════════════════
   HP RECEIPT CREATION  ← pixel-perfect match to screenshots
═══════════════════════════════════════════════════════════════ */
const HpReceipt = ({customers,onUpdate,settings,addLog,user,initCust}) => {
  const [hp,setHp]=useState(initCust?.hpNumber||"");
  const [sel,setSel]=useState(initCust||null);
  const [sRes,setSRes]=useState([]);
  const [dues,setDues]=useState("");const[def,setDef]=useState("");
  const [hl,setHl]=useState("0");const[al,setAl]=useState("0");
  const [total,setTotal]=useState("");const[mode,setMode]=useState("Cash");
  const [rcDate,setRcDate]=useState(tod());const[coll,setColl]=useState(user.name);
  const [rem,setRem]=useState("");const[visr,setVisr]=useState("");const[prom,setProm]=useState("");
  const [print,setPrint]=useState(null);

  useEffect(()=>{
    if(!hp){setSRes([]);return;}
    const q=hp.toLowerCase();
    setSRes(customers.filter(c=>[c.hpNumber,c.regNumber,c.customerName,c.mobile,c.loanNumber].some(v=>v?.toLowerCase().includes(q))).slice(0,8));
  },[hp,customers]);

  const pick = c => {
    setSel(c);setHp("");setSRes([]);
    const ld=ldays(c.nextDueDate);
    const lc=ld*Number(c.latePerDay||0);
    setDues(String(Number(c.emiAmount||0)));
    setDef(lc>0?String(lc):"0");
    setHl("0");setAl("0");setTotal(String(Number(c.emiAmount||0)+lc));
    setRem("");setVisr("");setProm("");
  };

  useEffect(()=>{
    setTotal(String(Number(dues||0)+Number(def||0)+Number(hl||0)+Number(al||0)));
  },[dues,def,hl,al]);

  const ld = sel?ldays(sel.nextDueDate):0;
  const totPaid = sel?(sel.payments||[]).reduce((s,p)=>s+Number(p.amount||0),0):0;

  const rcptNo = useMemo(()=>{
    const pre=settings?.receiptPrefix||"RCP";
    const cnt=customers.flatMap(c=>c.payments||[]).length;
    return`${pre}-${String(Number(settings?.nextRcptNo||178)+cnt).padStart(4,"0")}`;
  },[customers,settings]);

  const save = () => {
    if(!sel){alert("Select a customer.");return;}
    if(!total||Number(total)<=0){alert("Enter valid amount.");return;}
    const rcpt={id:gid(),rcptNo,date:rcDate,amount:Number(total),emiAmount:Number(dues||0),
      defaultAmt:Number(def||0),handLoan:Number(hl||0),addLess:Number(al||0),
      mode,collector:coll,remarks:rem,lateDays:ld,lateCharge:Number(def||0),
      createdAt:new Date().toISOString()};
    const upd={...sel,payments:[...(sel.payments||[]),rcpt],lastRcptDate:rcDate,
      colVisit:rcDate,visitResult:visr||sel.visitResult,promiseDt:prom||sel.promiseDt};
    onUpdate(upd);
    addLog({action:"PAYMENT",entity:"Customer",entityId:sel.id,details:`${rcpt.rcptNo}: ${fmt(rcpt.amount)} — ${sel.customerName}`});
    setPrint({c:upd,p:rcpt});setSel(null);setDues("");setDef("");setHl("0");setAl("0");setTotal("");
  };

  const pendDues = sel?Array.from({length:Math.max(0,Number(sel.installments||12)-(sel.payments||[]).length)},(_,i)=>({
    dueNo:(sel.payments||[]).length+i+1,
    dueDate:addM(sel.nextDueDate||sel.loanDate,i),
    due:Number(sel.emiAmount||0),
  })).slice(0,6):[];

  const IR = ({label,val,red,mn}) => (
    <div style={{display:"flex",justifyContent:"space-between",padding:"3px 0",fontSize:11,borderBottom:"1px solid rgba(0,0,0,.08)"}}>
      <span style={{color:"rgba(0,0,0,.5)"}}>{label}</span>
      <span style={{fontWeight:700,color:red?C.red:C.tx,fontFamily:mn?"'IBM Plex Mono',monospace":"inherit"}}>{val}</span>
    </div>
  );

  return (
    <div>
      {/* Search bar */}
      <div style={{background:C.white,borderRadius:8,border:`1px solid ${C.bdr}`,padding:"11px 14px",marginBottom:11,position:"relative"}}>
        <div style={{display:"flex",gap:10,alignItems:"center"}}>
          <div style={{flex:1,position:"relative"}}>
            <I v={hp} on={e=>setHp(e.target.value)} ph="🔍  HP No · Reg No · Customer Name · Mobile Number..."/>
            {sRes.length>0&&(
              <div style={{position:"absolute",top:"100%",left:0,right:0,background:C.white,
                border:`1px solid ${C.bdr}`,borderRadius:"0 0 8px 8px",zIndex:200,boxShadow:"0 8px 24px rgba(0,0,0,.15)"}}>
                {sRes.map(c=>(
                  <div key={c.id} onClick={()=>pick(c)}
                    style={{padding:"9px 13px",cursor:"pointer",borderBottom:"1px solid #EEF2F7",display:"flex",justifyContent:"space-between"}}
                    onMouseEnter={e=>e.currentTarget.style.background=C.hov}
                    onMouseLeave={e=>e.currentTarget.style.background=C.white}>
                    <div><p style={{margin:0,fontWeight:700,fontSize:12}}>{c.customerName}
                      <span style={{color:C.amber,fontWeight:400,marginLeft:8,fontFamily:"'IBM Plex Mono',monospace"}}>#{c.hpNumber}</span></p>
                      <p style={{margin:0,fontSize:10,color:C.txMt,fontFamily:"'IBM Plex Mono',monospace"}}>{c.mobile} · {c.regNumber} · {c.vehicleModel}</p></div>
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
        /* ── Receipt form — aqua green background like screenshot ── */
        <div style={{display:"grid",gridTemplateColumns:"1fr 290px",gap:13}}>
          <div style={{background:C.rcBg,border:`2px solid ${C.rcBdr}`,borderRadius:8,padding:"14px 18px"}}>
            {/* Green title bar */}
            <div style={{background:C.rcHdr,borderRadius:5,padding:"6px 14px",marginBottom:12,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <span style={{color:"#fff",fontWeight:700,fontSize:13,fontFamily:"'IBM Plex Mono',monospace"}}>HP RECEIPT CREATION</span>
              <span style={{color:"rgba(255,255,255,.5)",fontSize:11}}>Express Finance System</span>
            </div>
            {/* Header fields row */}
            <div style={{display:"grid",gridTemplateColumns:"auto 1fr auto 1fr auto 1fr auto 1fr",gap:"4px 10px",alignItems:"center",marginBottom:10}}>
              <span style={{fontSize:11,fontWeight:700}}>HP No</span>
              <I v={sel.hpNumber} ro sx={{fontWeight:800,color:C.amber,fontFamily:"'IBM Plex Mono',monospace"}}/>
              <span style={{fontSize:11,fontWeight:700}}>Reg No</span>
              <I v={sel.regNumber} ro sx={{fontFamily:"'IBM Plex Mono',monospace"}}/>
              <span style={{fontSize:11,fontWeight:700}}>Rcpt No</span>
              <I v={rcptNo} ro sx={{fontWeight:700,fontFamily:"'IBM Plex Mono',monospace"}}/>
              <span style={{fontSize:11,fontWeight:700}}>Date</span>
              <I v={rcDate} on={e=>setRcDate(e.target.value)} type="date"/>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"auto 1fr auto 1fr",gap:"4px 10px",alignItems:"center",marginBottom:10}}>
              <span style={{fontSize:11,fontWeight:700}}>Party Name</span>
              <I v={sel.customerName} ro sx={{fontWeight:700}}/>
              <span style={{fontSize:11,fontWeight:700}}>Cell</span>
              <I v={sel.mobile} ro sx={{fontFamily:"'IBM Plex Mono',monospace"}}/>
            </div>
            <HR/>
            {/* Amount fields — exact layout from screenshot */}
            <div style={{display:"grid",gridTemplateColumns:"100px 140px 1fr",gap:"7px 12px",alignItems:"center"}}>
              <span style={{fontWeight:700,fontSize:13,color:"#0D4D2C"}}>Dues</span>
              <I v={dues} on={e=>setDues(e.target.value)} type="number" sx={{fontFamily:"'IBM Plex Mono',monospace"}}/>
              <span style={{fontSize:11,color:"rgba(0,0,0,.4)"}}>Current EMI amount</span>

              <span style={{fontWeight:700,fontSize:13,color:"#0D4D2C"}}>Default</span>
              <I v={def} on={e=>setDef(e.target.value)} type="number" sx={{fontFamily:"'IBM Plex Mono',monospace",borderColor:ld>0?C.red:C.bdr,color:ld>0?C.red:C.tx}}/>
              <span style={{fontSize:11,color:C.red}}>prin: 0.00 int: {fmtN(def)}</span>

              <span style={{fontWeight:700,fontSize:13,color:"#0D4D2C"}}>Hand Loan</span>
              <I v={hl} on={e=>setHl(e.target.value)} type="number" sx={{fontFamily:"'IBM Plex Mono',monospace"}}/>
              <span style={{fontSize:11,color:"rgba(0,0,0,.4)"}}>Additional loan amount</span>

              <span style={{fontWeight:700,fontSize:13,color:"#0D4D2C"}}>Add/Less</span>
              <I v={al} on={e=>setAl(e.target.value)} type="number" sx={{fontFamily:"'IBM Plex Mono',monospace"}}/>
              <span style={{fontSize:11,color:"rgba(0,0,0,.4)"}}>+ve add, −ve deduct</span>

              <span style={{fontWeight:800,fontSize:15}}>Total</span>
              <I v={total} on={e=>setTotal(e.target.value)} type="number"
                sx={{fontWeight:800,fontSize:15,borderColor:C.amber,color:C.green,fontFamily:"'IBM Plex Mono',monospace"}}/>
              <div>
                <Lb c="Pay Mode"/>
                <Sl v={mode} on={e=>setMode(e.target.value)} opts={PAY_MODES}/>
              </div>
            </div>
            <HR/>
            {/* Due details table */}
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
              <span style={{fontSize:11,fontWeight:700,color:C.txM}}>Due Details</span>
              <span style={{fontSize:11,fontWeight:700,color:C.txM}}>Def Details</span>
            </div>
            <div style={{overflowX:"auto",borderRadius:5,border:`1px solid ${C.rcBdr}`}}>
              <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}>
                <thead><tr>
                  {["Due No","Due Date","Due","Rcvd","Def Days","Def","Prv Bal","Rcvd"].map((h,i)=>(
                    <th key={i} style={{padding:"5px 8px",background:"rgba(46,125,82,.15)",color:"#0D4D2C",fontWeight:700,
                      fontSize:10,textAlign:["Due","Rcvd","Def","Prv Bal"].includes(h)?"right":"left",
                      borderBottom:`1px solid ${C.rcBdr}`,fontFamily:"'IBM Plex Mono',monospace",borderRight:h==="Rcvd"&&i===3?`1px solid ${C.rcBdr}`:"none"}}>{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {pendDues.map((d,i)=>{
                    const past=new Date(d.dueDate)<new Date();
                    return <tr key={d.dueNo} style={{background:i%2?"rgba(255,255,255,.5)":"rgba(255,255,255,.25)"}}>
                      <td style={{padding:"5px 8px",fontWeight:700,fontFamily:"'IBM Plex Mono',monospace"}}>{d.dueNo}</td>
                      <td style={{padding:"5px 8px",color:past?C.red:"#0D4D2C",fontFamily:"'IBM Plex Mono',monospace"}}>{fmtD(d.dueDate)}</td>
                      <td style={{padding:"5px 8px",textAlign:"right",fontWeight:700,fontFamily:"'IBM Plex Mono',monospace"}}>{fmtN(d.due)}</td>
                      <td style={{padding:"5px 8px",textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",borderRight:`1px solid ${C.rcBdr}`}}>{i===0&&ld>0?<span style={{color:C.green}}>{fmtN(def)}</span>:"—"}</td>
                      <td style={{padding:"5px 8px",textAlign:"right",color:C.red,fontFamily:"'IBM Plex Mono',monospace"}}>{i===0&&ld>0?ld:"—"}</td>
                      <td style={{padding:"5px 8px",textAlign:"right",color:C.red,fontFamily:"'IBM Plex Mono',monospace"}}>{i===0&&ld>0?fmtN(def):"—"}</td>
                      <td style={{padding:"5px 8px",textAlign:"right",fontFamily:"'IBM Plex Mono',monospace"}}>—</td>
                      <td style={{padding:"5px 8px",textAlign:"right",fontFamily:"'IBM Plex Mono',monospace"}}>{i===0&&ld>0?<span style={{color:C.green}}>{fmtN(def)}</span>:"—"}</td>
                    </tr>;
                  })}
                  {!pendDues.length&&<tr><td colSpan={8} style={{textAlign:"center",padding:14,color:"rgba(0,0,0,.4)"}}>All dues cleared ✅</td></tr>}
                </tbody>
              </table>
            </div>
            {/* Visit & remarks */}
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"8px 12px",marginTop:10}}>
              <Fd label="Collector"><I v={coll} on={e=>setColl(e.target.value)} ph="Staff name"/></Fd>
              <Fd label="Visit Result"><I v={visr} on={e=>setVisr(e.target.value)} ph="Result"/></Fd>
              <Fd label="Promise Date"><I v={prom} on={e=>setProm(e.target.value)} type="date"/></Fd>
              <Fd label="Remarks" span="3"><I v={rem} on={e=>setRem(e.target.value)} ph="Optional remarks"/></Fd>
            </div>
            {/* Bottom row — Tot Dues / Paid / Pend + buttons */}
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:12}}>
              <div style={{display:"flex",gap:4}}>
                {[["Tot. Dues",sel.installments||"—"],["Paid Dues",(sel.payments||[]).length],["Pend Dues",Math.max(0,Number(sel.installments||0)-(sel.payments||[]).length)]].map(([l,v])=>(
                  <div key={l} style={{background:"rgba(255,255,255,.6)",borderRadius:5,padding:"5px 12px",textAlign:"center",minWidth:64}}>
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

          {/* Right panel */}
          <div>
            <div style={{background:C.white,border:`1px solid ${C.bdr}`,borderRadius:8,padding:"13px 15px",marginBottom:12}}>
              {/* Photo placeholder */}
              <div style={{width:"100%",height:90,background:"#E8F5E9",border:`1px dashed ${C.rcBdr}`,borderRadius:6,
                display:"flex",alignItems:"center",justifyContent:"center",marginBottom:12,flexDirection:"column",gap:4}}>
                <span style={{fontSize:28,opacity:.3}}>📷</span>
                <span style={{fontSize:10,color:"rgba(0,0,0,.3)"}}>Photo</span>
              </div>
              <p style={{fontWeight:700,fontSize:12,margin:"0 0 7px"}}>📋 Loan Info</p>
              <IR label="Loan Amt" val={fmt(sel.loanAmount)} mn/>
              <IR label="Loan Dt" val={fmtD(sel.loanDate)}/>
              <IR label="Last Rcpt Dt" val={fmtD(sel.lastRcptDate)} red={!sel.lastRcptDate}/>
              <IR label="Ins Expiry Dt" val={fmtD(sel.insExpiryDate)} red={sel.insExpiryDate&&new Date(sel.insExpiryDate)<new Date()}/>
              <IR label="Coln Visit" val={sel.colVisit?fmtD(sel.colVisit):"—"}/>
              <IR label="Visit Result" val={sel.visitResult||"—"}/>
              <IR label="Promise Dt" val={fmtD(sel.promiseDt)}/>
            </div>
            <div style={{background:C.white,border:`1px solid ${C.bdr}`,borderRadius:8,padding:"13px 15px",marginBottom:12}}>
              <p style={{fontWeight:700,fontSize:12,margin:"0 0 9px"}}>📊 Account</p>
              {[["Loan Amount",fmt(sel.loanAmount),C.blue],["Total Paid",fmt(totPaid),C.green],
                ["Current Due",fmt(Number(sel.emiAmount||0)+ld*Number(sel.latePerDay||0)),ld>0?C.red:C.amber],
                ["Late Fine",ld>0?fmt(ld*Number(sel.latePerDay||0)):"—",C.red]].map(([l,v,c])=>(
                <div key={l} style={{display:"flex",justifyContent:"space-between",padding:"4px 0",borderBottom:"1px solid #EEF2F7"}}>
                  <span style={{fontSize:11,color:C.txMt}}>{l}</span>
                  <span style={{fontWeight:800,fontSize:12,color:c,fontFamily:"'IBM Plex Mono',monospace"}}>{v}</span>
                </div>
              ))}
              {ld>0&&<div style={{background:C.rLt,borderRadius:6,padding:"7px 10px",marginTop:7}}>
                <p style={{margin:0,fontSize:11,fontWeight:700,color:C.red}}>⚠ {ld} days overdue</p>
                <p style={{margin:"2px 0 0",fontSize:11,color:C.red,fontFamily:"'IBM Plex Mono',monospace"}}>Fine: {fmt(ld*Number(sel.latePerDay||0))}</p>
              </div>}
            </div>
            <div style={{background:C.white,border:`1px solid ${C.bdr}`,borderRadius:8,padding:"13px 15px"}}>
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
        <div style={{textAlign:"center",padding:"60px 0",background:C.white,borderRadius:8,border:`2px dashed ${C.bdr}`}}>
          <p style={{fontSize:38,marginBottom:12}}>🔍</p>
          <p style={{fontSize:14,color:C.txMt,fontWeight:600}}>Search customer to create receipt</p>
          <p style={{fontSize:12,color:C.txMt,marginTop:6}}>HP No · Reg No · Customer Name · Mobile — or press F7</p>
        </div>
      )}

      {/* Print receipt modal */}
      {print&&(
        <Mo title="Payment Receipt" onClose={()=>setPrint(null)} width={480}
          footer={<><Bt c="🖨️ Print" on={()=>window.print()}/><Bt c="Close" on={()=>setPrint(null)} v="outline"/></>}>
          <div style={{background:C.rcBg,border:`2px dashed ${C.rcBdr}`,borderRadius:8,padding:"18px 22px"}}>
            <div style={{textAlign:"center",marginBottom:13}}>
              <h3 style={{margin:0,fontSize:17,fontWeight:800,color:"#0D4D2C"}}>{settings?.company?.name||APP}</h3>
              <p style={{margin:"2px 0",fontSize:11,color:"rgba(0,0,0,.5)"}}>{settings?.company?.address||""}</p>
              <div style={{background:C.rcHdr,borderRadius:5,padding:"4px 14px",display:"inline-block",marginTop:7}}>
                <span style={{color:"#fff",fontSize:12,fontWeight:700,fontFamily:"'IBM Plex Mono',monospace"}}>RECEIPT — {print.p.rcptNo}</span>
              </div>
            </div>
            <HR/>
            {[["Customer",print.c.customerName],["HP Number",print.c.hpNumber],["Reg. Number",print.c.regNumber||"—"],
              ["Vehicle",print.c.vehicleModel||"—"],["Date",fmtD(print.p.date)],["Pay Mode",print.p.mode],
              ["Collected By",print.p.collector],["EMI Amount",fmt(print.p.emiAmount)],
              ["Late Fine",fmt(print.p.lateCharge)],["Remarks",print.p.remarks||"—"]].map(([k,v])=>(
              <div key={k} style={{display:"flex",justifyContent:"space-between",fontSize:12,padding:"5px 0",borderBottom:"1px solid rgba(0,0,0,.1)"}}>
                <span style={{color:"rgba(0,0,0,.5)"}}>{k}</span><span style={{fontWeight:600}}>{v}</span>
              </div>
            ))}
            <div style={{display:"flex",justifyContent:"space-between",marginTop:12,padding:"10px 0",borderTop:`2px solid ${C.rcHdr}`}}>
              <span style={{fontWeight:800,fontSize:15}}>Total Received</span>
              <span style={{fontWeight:800,fontSize:20,color:C.green,fontFamily:"'IBM Plex Mono',monospace"}}>{fmt(print.p.amount)}</span>
            </div>
            <p style={{fontSize:10,color:"rgba(0,0,0,.4)",textAlign:"center",marginTop:9}}>Thank you for your payment. Please retain this receipt.</p>
          </div>
        </Mo>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════
   SETTLEMENT CREATION — from screenshot (Image 3)
   Modes: Normal, Due Red, Flat, Dim + IRR display
═══════════════════════════════════════════════════════════════ */
const Settlement = ({customers,onUpdate,addLog}) => {
  const [q,setQ]=useState(""),[sRes,setSRes]=useState([]),[sel,setSel]=useState(null);
  const [disc,setDisc]=useState("0"),[sDate,setSDate]=useState(tod());
  const [done,setDone]=useState(null);
  const [mode,setMode]=useState("Normal"); // Normal | DueRed | Flat | Dim
  const [flatAmt,setFlatAmt]=useState(""); const [dimAmt,setDimAmt]=useState("");
  const [dueRedAmt,setDueRedAmt]=useState(""); const [flatMonthly,setFlatMonthly]=useState(false);
  const [verifChecked,setVerifChecked]=useState(false); const [byVehSale,setByVehSale]=useState(false);

  useEffect(()=>{
    if(!q){setSRes([]);return;}
    const qq=q.toLowerCase();
    setSRes(customers.filter(c=>[c.hpNumber,c.customerName,c.mobile,c.regNumber].some(v=>v?.toLowerCase().includes(qq))).slice(0,8));
  },[q,customers]);

  const totPaid=sel?(sel.payments||[]).reduce((s,p)=>s+Number(p.amount||0),0):0;
  const outstanding=sel?Math.max(0,Number(sel.loanAmount||0)-totPaid):0;

  const calcSettle=()=>{
    if(mode==="Flat") return Number(flatAmt||0);
    if(mode==="Dim") return Number(dimAmt||0);
    if(mode==="DueRed") return outstanding-Number(dueRedAmt||0);
    return outstanding-Number(disc||0);
  };
  const settleAmt=calcSettle();

  // Simple IRR estimate
  const irr=sel&&sel.loanAmount&&sel.installments&&sel.emiAmount?
    ((Number(sel.emiAmount)*Number(sel.installments)-Number(sel.loanAmount))/Number(sel.loanAmount)*100/Number(sel.installments)*12).toFixed(2):0;

  const doSettle=()=>{
    if(!sel)return;
    if(!window.confirm(`Settle ${sel.customerName} for ${fmt(settleAmt)}?`))return;
    const upd={...sel,status:"closed",settlementDate:sDate,settlementAmt:settleAmt,discount:Number(disc),settlementMode:mode};
    onUpdate(upd);addLog({action:"SETTLEMENT",entity:"Customer",entityId:sel.id,details:`${sel.customerName}: ${fmt(settleAmt)} (${mode})`});
    setDone({c:sel,settleAmt,disc:Number(disc),date:sDate,mode});setSel(null);setQ("");setSRes([]);
  };

  const ModeBtn=({id,label})=>(
    <label style={{display:"flex",alignItems:"center",gap:5,fontSize:12,cursor:"pointer",fontWeight:mode===id?700:400}}>
      <input type="radio" name="smode" checked={mode===id} onChange={()=>setMode(id)}
        style={{accentColor:C.amber}}/>{label}
    </label>
  );

  return (
    <div>
      {/* Search */}
      <div style={{background:C.white,borderRadius:8,border:`1px solid ${C.bdr}`,padding:"13px 15px",marginBottom:13}}>
        <p style={{fontWeight:700,fontSize:13,marginBottom:9}}>🔍 Search Customer for Settlement</p>
        <div style={{position:"relative",width:420}}>
          <I v={q} on={e=>setQ(e.target.value)} ph="HP No, Customer Name or Mobile..."/>
          {sRes.length>0&&(
            <div style={{position:"absolute",top:"100%",left:0,right:0,background:C.white,
              border:`1px solid ${C.bdr}`,borderRadius:"0 0 8px 8px",zIndex:100,boxShadow:"0 6px 20px rgba(0,0,0,.12)"}}>
              {sRes.map(c=>(
                <div key={c.id} onClick={()=>{setSel(c);setQ("");setSRes([]);setDisc("0");setFlatAmt("");setDimAmt("");setDueRedAmt("");}}
                  style={{padding:"9px 13px",cursor:"pointer",borderBottom:"1px solid #EEF2F7"}}
                  onMouseEnter={e=>e.currentTarget.style.background=C.hov}
                  onMouseLeave={e=>e.currentTarget.style.background=C.white}>
                  <p style={{margin:0,fontWeight:700,fontSize:12}}>{c.customerName} <span style={{color:C.amber}}>#{c.hpNumber}</span></p>
                  <p style={{margin:0,fontSize:10,color:C.txMt}}>{c.regNumber} · {c.mobile}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {sel&&(
        <div style={{display:"grid",gridTemplateColumns:"1fr 300px",gap:13}}>
          {/* Left — settlement form */}
          <div style={{background:C.white,borderRadius:8,border:`1px solid ${C.bdr}`,padding:"14px 18px"}}>
            {/* Header with HP/Reg/Rcpt/Date like screenshot */}
            <div style={{display:"grid",gridTemplateColumns:"auto 160px auto 160px auto 100px auto 120px",gap:"4px 10px",alignItems:"center",marginBottom:10}}>
              <span style={{fontSize:11,fontWeight:700}}>HP No</span>
              <I v={sel.hpNumber} ro sx={{fontWeight:800,color:C.amber,fontFamily:"'IBM Plex Mono',monospace"}}/>
              <span style={{fontSize:11,fontWeight:700}}>Reg No</span>
              <I v={sel.regNumber||""} ro sx={{fontFamily:"'IBM Plex Mono',monospace"}}/>
              <span style={{fontSize:11,fontWeight:700}}>Rcpt No</span>
              <I v={String((sel.payments||[]).length+1)} ro sx={{fontFamily:"'IBM Plex Mono',monospace"}}/>
              <span style={{fontSize:11,fontWeight:700}}>Date</span>
              <I v={sDate} on={e=>setSDate(e.target.value)} type="date"/>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"auto 1fr",gap:"4px 10px",alignItems:"center",marginBottom:12}}>
              <span style={{fontSize:11,fontWeight:700}}>Party Name</span>
              <I v={sel.customerName} ro sx={{fontWeight:700}}/>
            </div>
            <HR/>

            {/* Mode selector — Normal / Due Red / Flat / Dim / Flat Monthly */}
            <div style={{display:"flex",gap:22,alignItems:"center",marginBottom:14,background:"#F8FAFC",
              border:`1px solid ${C.bdr}`,borderRadius:6,padding:"10px 14px",flexWrap:"wrap"}}>
              <ModeBtn id="Normal" label="Normal"/>
              <div style={{display:"flex",alignItems:"center",gap:6}}>
                <ModeBtn id="DueRed" label="Due Red"/>
                {mode==="DueRed"&&<I v={dueRedAmt} on={e=>setDueRedAmt(e.target.value)} type="number" ph="0" sx={{width:100}}/>}
              </div>
              <div style={{display:"flex",alignItems:"center",gap:6}}>
                <ModeBtn id="Flat" label="Flat"/>
                {mode==="Flat"&&<I v={flatAmt} on={e=>setFlatAmt(e.target.value)} type="number" ph="0" sx={{width:100}}/>}
              </div>
              <div style={{display:"flex",alignItems:"center",gap:6}}>
                <ModeBtn id="Dim" label="Dim"/>
                {mode==="Dim"&&<I v={dimAmt} on={e=>setDimAmt(e.target.value)} type="number" ph="0" sx={{width:100}}/>}
              </div>
              <label style={{display:"flex",alignItems:"center",gap:5,fontSize:12,cursor:"pointer",marginLeft:"auto"}}>
                <input type="checkbox" checked={flatMonthly} onChange={e=>setFlatMonthly(e.target.checked)} style={{accentColor:C.amber,width:13,height:13}}/>
                Flat Monthly
              </label>
            </div>

            {/* Amount fields */}
            <div style={{display:"grid",gridTemplateColumns:"130px 180px",gap:"8px 18px",alignItems:"center",marginBottom:14}}>
              <span style={{fontWeight:700,fontSize:13,color:C.txM}}>Principle</span>
              <I v={fmtN(Number(sel.loanAmount)||0)} ro sx={{fontFamily:"'IBM Plex Mono',monospace"}}/>
              <span style={{fontWeight:700,fontSize:13,color:C.txM}}>Interest</span>
              <I v={sel.interest||"18"} ro sx={{fontFamily:"'IBM Plex Mono',monospace"}}/>
              <span style={{fontWeight:700,fontSize:13,color:C.txM}}>Default</span>
              <I v={fmtN(sel.payments?.reduce((s,p)=>s+Number(p.lateCharge||0),0)||0)} ro sx={{fontFamily:"'IBM Plex Mono',monospace",color:C.red}}/>
              <span style={{fontWeight:700,fontSize:13,color:C.txM}}>Hand Loan</span>
              <I v={fmtN(sel.payments?.reduce((s,p)=>s+Number(p.handLoan||0),0)||0)} ro sx={{fontFamily:"'IBM Plex Mono',monospace"}}/>
              <span style={{fontWeight:700,fontSize:13,color:C.txM}}>Add/Less</span>
              {mode==="Normal"?<I v={disc} on={e=>setDisc(e.target.value)} type="number" sx={{fontFamily:"'IBM Plex Mono',monospace"}}/>:<I v="0" ro sx={{fontFamily:"'IBM Plex Mono',monospace"}}/>}
              <span style={{fontWeight:800,fontSize:15}}>Total</span>
              <I v={fmtN(settleAmt)} ro sx={{fontWeight:800,fontSize:15,color:C.green,borderColor:C.amber,fontFamily:"'IBM Plex Mono',monospace"}}/>
              <span style={{fontWeight:700,fontSize:13,color:C.txM}}>Pay Mode</span>
              <Sl v={mode} on={()=>{}} opts={PAY_MODES}/>
            </div>

            {/* Due schedule table */}
            <SB t="Due Details" icon="📋"/>
            <div style={{overflowX:"auto",borderRadius:6,border:`1px solid ${C.bdr}`,background:C.white,marginBottom:12}}>
              <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}>
                <thead><tr>
                  {["Due No","Due Date","Late Days","Due","Def","Def Bal","Due","Def"].map((h,i)=>(
                    <th key={i} style={{padding:"5px 9px",background:"#E8EEF5",color:C.txM,fontWeight:700,fontSize:10,
                      textAlign:["Due","Def","Def Bal"].includes(h)?"right":"left",
                      borderBottom:`1px solid ${C.bdr}`,fontFamily:"'IBM Plex Mono',monospace"}}>
                      {i===6?"Rcv Due":i===7?"Rcv Def":h}
                    </th>
                  ))}
                </tr></thead>
                <tbody>
                  {Array.from({length:Math.max(0,Number(sel.installments||12)-(sel.payments||[]).length)},(_,i)=>{
                    const dueDate=addM(sel.nextDueDate||sel.loanDate,i);
                    const ld=ldays(dueDate);
                    const lf=ld*Number(sel.latePerDay||0);
                    return <tr key={i} style={{background:i%2?C.str:C.white}}>
                      <td style={{padding:"5px 9px",fontFamily:"'IBM Plex Mono',monospace",fontWeight:700}}>{(sel.payments||[]).length+i+1}</td>
                      <td style={{padding:"5px 9px",color:ld>0?C.red:"inherit",fontFamily:"'IBM Plex Mono',monospace"}}>{fmtD(dueDate)}</td>
                      <td style={{padding:"5px 9px",textAlign:"right",color:C.red,fontFamily:"'IBM Plex Mono',monospace"}}>{ld>0?ld:"—"}</td>
                      <td style={{padding:"5px 9px",textAlign:"right",fontFamily:"'IBM Plex Mono',monospace"}}>{fmtN(Number(sel.emiAmount||0))}</td>
                      <td style={{padding:"5px 9px",textAlign:"right",color:C.red,fontFamily:"'IBM Plex Mono',monospace"}}>{lf>0?fmtN(lf):"—"}</td>
                      <td style={{padding:"5px 9px",textAlign:"right",fontFamily:"'IBM Plex Mono',monospace"}}>{fmtN(Number(sel.emiAmount||0)+lf)}</td>
                      <td style={{padding:"5px 9px",textAlign:"right",fontFamily:"'IBM Plex Mono',monospace"}}>—</td>
                      <td style={{padding:"5px 9px",textAlign:"right",fontFamily:"'IBM Plex Mono',monospace"}}>—</td>
                    </tr>;
                  }).slice(0,5)}
                  {Number(sel.installments||12)-(sel.payments||[]).length===0&&<tr><td colSpan={8} style={{textAlign:"center",padding:12,color:C.txMt}}>All dues cleared</td></tr>}
                </tbody>
              </table>
            </div>

            {/* Bottom bar — IRR, By Veh Sale, Verified, Save */}
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:8}}>
              <div style={{display:"flex",gap:10}}>
                <span style={{background:C.aLt,border:`1px solid ${C.amber}`,borderRadius:5,padding:"4px 12px",
                  fontSize:12,fontWeight:700,color:C.amber,fontFamily:"'IBM Plex Mono',monospace"}}>
                  IRR : {irr} %
                </span>
              </div>
              <div style={{display:"flex",alignItems:"center",gap:14}}>
                <label style={{display:"flex",alignItems:"center",gap:5,fontSize:12,cursor:"pointer"}}>
                  <input type="checkbox" checked={byVehSale} onChange={e=>setByVehSale(e.target.checked)} style={{accentColor:C.amber,width:13,height:13}}/>
                  By Veh sale
                </label>
                <label style={{display:"flex",alignItems:"center",gap:5,fontSize:12,cursor:"pointer"}}>
                  <input type="checkbox" checked={verifChecked} onChange={e=>setVerifChecked(e.target.checked)} style={{accentColor:C.green,width:13,height:13}}/>
                  Verified
                </label>
                <Bt c="Cold" on={()=>{}} v="secondary" sm/>
                <Bt c={`✅ Settle — ${fmt(settleAmt)}`} on={doSettle} v="success" dis={settleAmt<=0}/>
              </div>
            </div>
          </div>

          {/* Right — loan summary */}
          <div style={{background:C.white,borderRadius:8,border:`1px solid ${C.bdr}`,padding:"13px 15px"}}>
            {/* Photo placeholder */}
            <div style={{width:"100%",height:90,background:"#E8F5E9",border:`1px dashed ${C.rcBdr}`,borderRadius:6,
              display:"flex",alignItems:"center",justifyContent:"center",marginBottom:12,flexDirection:"column",gap:4}}>
              <span style={{fontSize:28,opacity:.3}}>📷</span>
              <span style={{fontSize:10,color:"rgba(0,0,0,.3)"}}>Add Party Photo Here…</span>
            </div>
            <p style={{fontWeight:700,fontSize:12,margin:"0 0 8px"}}>📊 Loan Summary</p>
            {[["Loan Dt",fmtD(sel.loanDate)],["Loan Amt",fmt(sel.loanAmount)],
              ["Tot. Dues",sel.installments||"—"],["Paid Dues",(sel.payments||[]).length],
              ["Pend Dues",Math.max(0,Number(sel.installments||0)-(sel.payments||[]).length)],
              ["Paid Prin",fmt(totPaid*0.7)],["Paid Int",fmt(totPaid*0.3)],
              ["Paid Default",fmt(sel.payments?.reduce((s,p)=>s+Number(p.lateCharge||0),0)||0)],
              ["Visit Result",sel.visitResult||"—"]].map(([l,v])=>(
              <div key={l} style={{display:"flex",justifyContent:"space-between",padding:"5px 0",borderBottom:"1px solid #EEF2F7",fontSize:12}}>
                <span style={{color:C.txMt}}>{l}</span><span style={{fontWeight:700}}>{v}</span>
              </div>
            ))}
            <div style={{background:C.aLt,borderRadius:6,padding:"9px 12px",marginTop:10}}>
              <p style={{margin:0,fontSize:11,color:"#92400E",fontWeight:700}}>Outstanding Balance</p>
              <p style={{margin:"3px 0 0",fontSize:18,fontWeight:800,color:C.red,fontFamily:"'IBM Plex Mono',monospace"}}>{fmt(outstanding)}</p>
            </div>
            {mode!=="Normal"&&<div style={{background:C.gLt,borderRadius:6,padding:"9px 12px",marginTop:8}}>
              <p style={{margin:0,fontSize:11,color:"#065F46",fontWeight:700}}>Settlement ({mode})</p>
              <p style={{margin:"3px 0 0",fontSize:18,fontWeight:800,color:C.green,fontFamily:"'IBM Plex Mono',monospace"}}>{fmt(settleAmt)}</p>
            </div>}
          </div>
        </div>
      )}

      {!sel&&<div style={{textAlign:"center",padding:"60px 0",background:C.white,borderRadius:8,border:`2px dashed ${C.bdr}`}}>
        <p style={{fontSize:38,marginBottom:12}}>💼</p>
        <p style={{fontSize:14,color:C.txMt,fontWeight:600}}>Search a customer to create settlement</p>
      </div>}

      {done&&(
        <Mo title="Settlement Complete" onClose={()=>setDone(null)} width={440}
          footer={<><Bt c="🖨️ Print" on={()=>window.print()}/><Bt c="Close" on={()=>setDone(null)} v="outline"/></>}>
          <div style={{background:C.gLt,borderRadius:10,padding:"20px 22px",textAlign:"center"}}>
            <p style={{fontSize:36,marginBottom:8}}>✅</p>
            <h3 style={{margin:0,fontSize:16,fontWeight:800}}>{done.c.customerName}</h3>
            <p style={{margin:"4px 0",color:C.txMt}}>{done.c.hpNumber} — Account Settled ({done.mode})</p>
            <div style={{margin:"13px 0",padding:"12px",background:"rgba(255,255,255,.6)",borderRadius:8}}>
              <p style={{fontSize:11,color:C.txMt,margin:"0 0 4px"}}>Settlement Amount</p>
              <p style={{fontSize:28,fontWeight:800,color:C.green,fontFamily:"'IBM Plex Mono',monospace",margin:0}}>{fmt(done.settleAmt)}</p>
              {done.disc>0&&<p style={{fontSize:11,color:C.txMt,marginTop:4}}>Discount: {fmt(done.disc)}</p>}
            </div>
            <p style={{fontSize:11,color:C.txMt}}>{fmtD(done.date)}</p>
          </div>
        </Mo>
      )}
    </div>
  );
};
const DueRpt = ({customers}) => {
  const now=new Date();now.setHours(0,0,0,0);
  const [fy,setFy]=useState("all"),[filter,setFilter]=useState("overdue");
  const list = useMemo(()=>{
    let r=customers.filter(c=>(fy==="all"||c.financialYear===fy)&&c.status==="active");
    if(filter==="overdue")r=r.filter(c=>c.nextDueDate&&new Date(c.nextDueDate)<now);
    if(filter==="today")r=r.filter(c=>c.nextDueDate===tod());
    return r.map(c=>({...c,ld:ldays(c.nextDueDate),lf:ldays(c.nextDueDate)*Number(c.latePerDay||0)})).sort((a,b)=>b.ld-a.ld);
  },[customers,fy,filter]);
  const totDue=list.reduce((s,c)=>s+Number(c.emiAmount||0)+c.lf,0);
  return <div>
    <div style={{display:"flex",gap:10,marginBottom:11,alignItems:"center",flexWrap:"wrap"}}>
      <Sl v={fy} on={e=>setFy(e.target.value)} opts={[{value:"all",label:"All Years"},...FY.map(y=>({value:y,label:y}))]} sx={{width:140}}/>
      <Sl v={filter} on={e=>setFilter(e.target.value)} opts={[{value:"all",label:"All Active"},{value:"overdue",label:"Overdue Only"},{value:"today",label:"Due Today"}]} sx={{width:140}}/>
      <div style={{marginLeft:"auto",display:"flex",gap:10,alignItems:"center"}}>
        <Bdg c={`${list.length} accounts`} color="blue"/>
        <span style={{fontWeight:800,fontSize:13,color:C.red,fontFamily:"'IBM Plex Mono',monospace"}}>Total: {fmt(totDue)}</span>
      </div>
    </div>
    <TW><table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
      <thead><tr>{[["HP No"],["Customer"],["Mobile"],["Reg No"],["Vehicle"],["Due Date"],["Late Days","ct"],["EMI","r"],["Late Fine","r"],["Total Due","r"]].map(([h,align])=><TH key={h} c={h} r={align==="r"} ct={align==="ct"}/>)}</tr></thead>
      <tbody>
        {!list.length&&<tr><td colSpan={10} style={{textAlign:"center",padding:32,color:C.txMt}}>No records.</td></tr>}
        {list.map((c,i)=><tr key={c.id} className="tr" style={{background:i%2?C.str:C.white}}>
          <TD c={<span style={{color:C.amber,fontWeight:800,fontFamily:"'IBM Plex Mono',monospace"}}>{c.hpNumber}</span>}/>
          <TD c={c.customerName} bold/><TD c={c.mobile} mn/><TD c={c.regNumber||"—"} mn/>
          <TD c={c.vehicleModel}/><TD c={<span style={{color:C.red}}>{fmtD(c.nextDueDate)}</span>}/>
          <TD c={<Bdg c={`${c.ld}d`} color={c.ld>30?"red":c.ld>7?"amber":"green"}/>} ct/>
          <TD c={fmtN(c.emiAmount)} r mn/><TD c={<span style={{color:C.red}}>{fmtN(c.lf)}</span>} r mn/>
          <TD c={<span style={{fontWeight:800,color:C.red,fontFamily:"'IBM Plex Mono',monospace"}}>{fmtN(Number(c.emiAmount||0)+c.lf)}</span>} r/>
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
      <span style={{fontSize:12,fontWeight:600}}>From:</span><I v={from} on={e=>setFrom(e.target.value)} type="date" sx={{width:140}}/>
      <span style={{fontSize:12,fontWeight:600}}>To:</span><I v={to} on={e=>setTo(e.target.value)} type="date" sx={{width:140}}/>
      <div style={{marginLeft:"auto",display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
        {Object.entries(byMode).map(([m,a])=><Bdg key={m} c={`${m}: ${fmt(a)}`} color="blue"/>)}
        <span style={{fontWeight:800,fontSize:13,color:C.green,fontFamily:"'IBM Plex Mono',monospace"}}>{fmt(total)}</span>
      </div>
    </div>
    <TW><table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
      <thead><tr>{[["Date"],["Receipt No"],["Customer"],["HP No"],["Vehicle"],["EMI","r"],["Fine","r"],["Amount","r"],["Mode"],["Collector"]].map(([h,align])=><TH key={h} c={h} r={align==="r"}/>)}</tr></thead>
      <tbody>
        {!fil.length&&<tr><td colSpan={10} style={{textAlign:"center",padding:32,color:C.txMt}}>No payments for period.</td></tr>}
        {fil.map((p,i)=><tr key={p.id} className="tr" style={{background:i%2?C.str:C.white}}>
          <TD c={fmtD(p.date)}/><TD c={p.rcptNo} mn bold col={C.amber}/>
          <TD c={p.cust.customerName} bold/><TD c={p.cust.hpNumber} mn/>
          <TD c={p.cust.vehicleModel}/><TD c={fmtN(p.emiAmount)} r mn/>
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
  const fyC=customers.filter(c=>c.financialYear===fy);
  const allPay=customers.flatMap(c=>(c.payments||[]));
  const fyChk=d=>{if(!d)return false;const dt=new Date(d);const y=parseInt(fy);return(dt.getFullYear()===y&&dt.getMonth()>=3)||(dt.getFullYear()===y+1&&dt.getMonth()<3);};
  const fyPay=allPay.filter(p=>fyChk(p.date));
  const fyExp=(expenses||[]).filter(e=>fyChk(e.date));
  const totColl=fyPay.reduce((s,p)=>s+Number(p.amount||0),0);
  const totFine=fyPay.reduce((s,p)=>s+Number(p.lateCharge||0),0);
  const totExp=fyExp.reduce((s,e)=>s+Number(e.amount||0),0);
  const net=totColl-totExp;
  const byCat=fyExp.reduce((m,e)=>{m[e.category]=(m[e.category]||0)+Number(e.amount||0);return m;},{});
  return <div>
    <div style={{display:"flex",gap:10,marginBottom:14,alignItems:"center"}}>
      <span style={{fontWeight:700,fontSize:13}}>Financial Year:</span>
      <Sl v={fy} on={e=>setFy(e.target.value)} opts={FY} sx={{width:150}}/>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:11,marginBottom:14}}>
      <SC label="Total Collection" value={fmt(totColl)} color={C.green} icon="💰"/>
      <SC label="Late Fine Collected" value={fmt(totFine)} color={C.amber} icon="⏰"/>
      <SC label="Total Expenses" value={fmt(totExp)} color={C.red} icon="💸"/>
      <SC label="Net Profit" value={fmt(net)} color={net>=0?C.green:C.red} icon={net>=0?"📈":"📉"}/>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:13}}>
      <div style={{background:C.white,borderRadius:8,border:`1px solid ${C.bdr}`,padding:"14px 17px"}}>
        <p style={{fontWeight:700,fontSize:13,margin:"0 0 11px"}}>💰 Income Summary</p>
        {[["EMI Collection",fmt(totColl-totFine)],["Late Fine Collected",fmt(totFine)],["Gross Income",fmt(totColl)],["Loans in FY",`${fyC.length} accounts`]].map(([l,v])=>(
          <div key={l} style={{display:"flex",justifyContent:"space-between",padding:"7px 0",borderBottom:"1px solid #EEF2F7",fontSize:13}}>
            <span style={{color:C.txMt}}>{l}</span>
            <span style={{fontWeight:800,color:C.green,fontFamily:"'IBM Plex Mono',monospace"}}>{v}</span>
          </div>
        ))}
        <div style={{display:"flex",justifyContent:"space-between",padding:"10px 0",marginTop:4,borderTop:`2px solid ${C.hdr}`}}>
          <span style={{fontWeight:800,fontSize:14}}>Net Profit / Loss</span>
          <span style={{fontWeight:800,fontSize:17,color:net>=0?C.green:C.red,fontFamily:"'IBM Plex Mono',monospace"}}>{fmt(net)}</span>
        </div>
      </div>
      <div style={{background:C.white,borderRadius:8,border:`1px solid ${C.bdr}`,padding:"14px 17px"}}>
        <p style={{fontWeight:700,fontSize:13,margin:"0 0 11px"}}>💸 Expense Breakdown</p>
        {Object.entries(byCat).length?Object.entries(byCat).map(([cat,amt])=>(
          <div key={cat} style={{display:"flex",justifyContent:"space-between",padding:"7px 0",borderBottom:"1px solid #EEF2F7",fontSize:13}}>
            <span style={{color:C.txMt}}>{cat}</span>
            <span style={{fontWeight:700,color:C.red,fontFamily:"'IBM Plex Mono',monospace"}}>{fmt(amt)}</span>
          </div>
        )):<p style={{color:C.txMt,fontSize:12}}>No expenses for this FY.</p>}
      </div>
    </div>
  </div>;
};

const SearchRpt = ({customers,onReceipt,onEdit,setPage}) => {
  const [q,setQ]=useState(""),[field,setField]=useState("all"),[minL,setMinL]=useState(""),[maxL,setMaxL]=useState("");
  const [selC,setSelC]=useState(null);
  const res=useMemo(()=>{
    if(!q&&!minL&&!maxL)return[];
    const qq=q.toLowerCase();
    return customers.filter(c=>{
      const fMap={all:[c.hpNumber,c.loanNumber,c.customerName,c.mobile,c.altMobile,c.regNumber,c.vehicleModel,c.guarantorName,c.area],
        hp:[c.hpNumber],loan:[c.loanNumber],name:[c.customerName],mobile:[c.mobile,c.altMobile],
        reg:[c.regNumber],model:[c.vehicleModel],guarantor:[c.guarantorName],area:[c.area]};
      const matchQ=!qq||(fMap[field]||fMap.all).some(v=>v?.toLowerCase().includes(qq));
      const la=Number(c.loanAmount||0);
      return matchQ&&(!minL||la>=Number(minL))&&(!maxL||la<=Number(maxL));
    });
  },[customers,q,field,minL,maxL]);

  const TB = ({label,shortcut,page,color}) => (
    <button onClick={()=>page&&setPage&&setPage(page)}
      style={{display:"flex",flexDirection:"column",alignItems:"center",padding:"6px 12px",
        background:color||C.white,border:`1px solid ${C.bdr}`,borderRadius:5,cursor:"pointer",
        fontFamily:"inherit",gap:1,minWidth:64}}>
      <span style={{fontSize:11,fontWeight:700,color:C.tx}}>{label}</span>
      {shortcut&&<span style={{fontSize:9,color:C.txMt,fontFamily:"'IBM Plex Mono',monospace"}}>{shortcut}</span>}
    </button>
  );

  return <div>
    {/* Action toolbar — like Image 4 Customer Search */}
    <div style={{background:C.white,borderRadius:8,border:`1px solid ${C.bdr}`,padding:"10px 14px",marginBottom:11,overflowX:"auto"}}>
      <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
        <TB label="New" shortcut="F7" page="hp_ledger"/>
        <TB label="Alter" shortcut="F4" page="hp_ledger"/>
        <TB label="Receipt" shortcut="F5" page="hp_receipt"/>
        <TB label="Settlement" shortcut="F6" page="settlement"/>
        <TB label="Re-Loan" shortcut="Ctl-F11" page="reloan"/>
        <TB label="Documents" shortcut="Ctl-F12" page="documents"/>
        <TB label="HL Pymt" shortcut="F11" page="hl_payment"/>
        <TB label="RTO" shortcut="F12" page="mst_rto"/>
        <TB label="Voucher" shortcut="F9" page="voucher"/>
        <TB label="Summary" shortcut="" page="rpt_pnl"/>
        <TB label="History" shortcut="F8" page="hp_party_history"/>
      </div>
    </div>

    {/* Search form */}
    <div style={{background:C.white,borderRadius:8,border:`1px solid ${C.bdr}`,padding:"13px 15px",marginBottom:11}}>
      <div style={{fontWeight:700,fontSize:12,color:C.hdr,marginBottom:9}}>CUSTOMER SEARCH</div>
      <div style={{display:"grid",gridTemplateColumns:"auto 1fr auto 1fr",gap:"7px 13px",alignItems:"center",marginBottom:8}}>
        <span style={{fontSize:11,fontWeight:600,fontStyle:"italic",textDecoration:"underline"}}>Name</span>
        <I v={field==="name"?q:""} on={e=>{setField("name");setQ(e.target.value);}} ph="" sx={{width:"100%"}}/>
        <span style={{fontSize:11,fontWeight:600}}>Broker</span>
        <I v="" ph="" ro/>
        <span style={{fontSize:11,fontWeight:600,fontStyle:"italic",textDecoration:"underline"}}>Reg. No</span>
        <I v={field==="reg"?q:""} on={e=>{setField("reg");setQ(e.target.value);}} ph=""/>
        <span style={{fontSize:11,fontWeight:600}}>Guarantor</span>
        <I v="" ph="" ro/>
        <span style={{fontSize:11,fontWeight:600,fontStyle:"italic",textDecoration:"underline"}}>Cha. No</span>
        <I v={field==="loan"?q:""} on={e=>{setField("loan");setQ(e.target.value);}} ph=""/>
        <span style={{fontSize:11,fontWeight:600}}>Loan Dt Fr</span>
        <I v="" type="date" ph=""/>
        <span style={{fontSize:11,fontWeight:600,fontStyle:"italic",textDecoration:"underline"}}>Model</span>
        <I v={field==="model"?q:""} on={e=>{setField("model");setQ(e.target.value);}} ph=""/>
        <span style={{fontSize:11,fontWeight:600}}>To</span>
        <I v="" type="date" ph=""/>
        <span style={{fontSize:11,fontWeight:600,fontStyle:"italic",textDecoration:"underline"}}>Area</span>
        <I v={field==="area"?q:""} on={e=>{setField("area");setQ(e.target.value);}} ph=""/>
        <span style={{fontSize:11,fontWeight:600}}>Loan Amt</span>
        <I v={minL} on={e=>setMinL(e.target.value)} type="number" ph=""/>
        <span style={{fontSize:11,fontWeight:600,fontStyle:"italic",textDecoration:"underline"}}>Mob No</span>
        <I v={field==="mobile"?q:""} on={e=>{setField("mobile");setQ(e.target.value);}} ph=""/>
        <div/>
        <div style={{display:"flex",gap:7}}>
          <div style={{display:"flex",gap:7,alignItems:"center"}}>
            <label style={{display:"flex",alignItems:"center",gap:4,fontSize:11,cursor:"pointer"}}>
              <input type="checkbox" defaultChecked style={{accentColor:C.amber}}/> Closed
            </label>
            <label style={{display:"flex",alignItems:"center",gap:4,fontSize:11,cursor:"pointer"}}>
              <input type="checkbox" defaultChecked style={{accentColor:C.blue}}/> Hp
            </label>
            <label style={{display:"flex",alignItems:"center",gap:4,fontSize:11,cursor:"pointer"}}>
              <input type="checkbox" defaultChecked style={{accentColor:C.green}}/> Loan
            </label>
            <label style={{display:"flex",alignItems:"center",gap:4,fontSize:11,cursor:"pointer"}}>
              <input type="checkbox" defaultChecked style={{accentColor:C.purple}}/> Deposit
            </label>
          </div>
        </div>
      </div>
      <div style={{display:"flex",gap:8,justifyContent:"flex-end"}}>
        <Bt c="Search Now" on={()=>{}} v="primary" sx={{padding:"6px 18px"}}/>
        <Bt c="New Search" on={()=>{setQ("");setField("all");setMinL("");setMaxL("");}} v="secondary" sx={{padding:"6px 18px"}}/>
      </div>
    </div>

    {/* Results */}
    {(q||minL||maxL)?<TW><table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
      <thead><tr>
        {[["Type","ct"],["Company","ct"],["A/c. No"],["Status","ct"],["Party Name"],["Address1"],["Reg No"]].map(([h,a])=><TH key={h} c={h} ct={a==="ct"}/>)}
      </tr></thead>
      <tbody>
        {!res.length&&<tr><td colSpan={7} style={{textAlign:"center",padding:24,color:C.txMt}}>No results found.</td></tr>}
        {res.map((c,i)=><tr key={c.id} className="tr" style={{background:i%2?C.str:C.white,cursor:"pointer"}}
          onClick={()=>setSelC(c===selC?null:c)}>
          <TD c={<Bdg c="HP" color="blue"/>} ct/>
          <TD c={<span style={{fontSize:10}}>Main</span>} ct/>
          <TD c={<span style={{color:C.amber,fontWeight:800,fontFamily:"'IBM Plex Mono',monospace"}}>{c.hpNumber}</span>}/>
          <TD c={<Bdg c={c.status} color={c.status==="active"?"green":c.status==="closed"?"":"red"}/>} ct/>
          <TD c={<><p style={{margin:0,fontWeight:700}}>{c.customerName}</p><p style={{margin:0,fontSize:10,color:C.txMt}}>{c.fatherName}</p></>}/>
          <TD c={<span style={{fontSize:11}}>{c.address||c.area||"—"}</span>}/>
          <TD c={<span style={{fontFamily:"'IBM Plex Mono',monospace"}}>{c.regNumber||"—"}</span>}/>
        </tr>)}
      </tbody>
    </table></TW>:<div style={{textAlign:"center",padding:"48px 0",color:C.txMt,background:C.white,borderRadius:8,border:`1px solid ${C.bdr}`}}>
      <p style={{fontSize:28}}>🔍</p>
      <p style={{fontWeight:600,fontSize:13}}>Click here…</p>
      <p style={{fontSize:11,marginTop:4}}>Use the search fields above to find customers</p>
    </div>}

    {selC&&(
      <div style={{marginTop:12,background:C.white,borderRadius:8,border:`1px solid ${C.bdr}`,padding:"12px 15px"}}>
        <div style={{display:"flex",gap:8,marginBottom:10,flexWrap:"wrap"}}>
          <Bt c="📄 Receipt" on={()=>onReceipt(selC)} v="primary" sm/>
          <Bt c="✏️ Edit" on={()=>onEdit(selC)} v="secondary" sm/>
          <Bt c="📜 History" on={()=>setPage&&setPage("hp_party_history")} v="info" sm/>
          <Bt c="💼 Settle" on={()=>setPage&&setPage("settlement")} v="purple" sm/>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:9}}>
          <SC label="Loan Amount" value={fmt(selC.loanAmount)} color={C.blue}/>
          <SC label="EMI" value={fmt(selC.emiAmount)} color={C.amber}/>
          <SC label="Receipts" value={(selC.payments||[]).length} color={C.green}/>
          <SC label="Status" value={selC.status} color={selC.status==="active"?C.green:C.red}/>
        </div>
      </div>
    )}
  </div>;
};

/* ═══════════════════════════════════════════════════════════════
   ACCOUNTS
═══════════════════════════════════════════════════════════════ */
const CashBook = ({customers,expenses}) => {
  const [date,setDate]=useState(tod()),[openBal,setOpenBal]=useState("0");
  const pays=useMemo(()=>customers.flatMap(c=>(c.payments||[]).filter(p=>p.date===date).map(p=>({...p,cust:c}))),[customers,date]);
  const exp=useMemo(()=>(expenses||[]).filter(e=>e.date===date),[expenses,date]);
  const rcpts=pays.reduce((s,p)=>s+Number(p.amount||0),0);
  const expts=exp.reduce((s,e)=>s+Number(e.amount||0),0);
  const closing=Number(openBal||0)+rcpts-expts;
  return <div>
    <div style={{display:"flex",gap:10,marginBottom:13,alignItems:"center",flexWrap:"wrap"}}>
      <Lb c="Date:"/><I v={date} on={e=>setDate(e.target.value)} type="date" sx={{width:160}}/>
      <Lb c="Opening Balance:"/><I v={openBal} on={e=>setOpenBal(e.target.value)} type="number" sx={{width:120}}/>
      <div style={{marginLeft:"auto",display:"flex",gap:9}}>
        {[["Opening",fmt(openBal),C.blue],["Receipts",fmt(rcpts),C.green],["Expenses",fmt(expts),C.red],["Closing",fmt(closing),C.amber]].map(([l,v,c])=>(
          <div key={l} style={{background:C.white,border:`1px solid ${C.bdr}`,borderRadius:7,padding:"7px 13px",textAlign:"center"}}>
            <p style={{margin:0,fontSize:9,color:C.txMt,textTransform:"uppercase"}}>{l}</p>
            <p style={{margin:"3px 0 0",fontSize:14,fontWeight:800,color:c,fontFamily:"'IBM Plex Mono',monospace"}}>{v}</p>
          </div>
        ))}
      </div>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:13}}>
      {[{bg:C.hdr,title:`💰 Receipts — ${fmtD(date)}`,rows:pays,cols:[["Customer",p=>p.cust.customerName],["Receipt No",p=>p.rcptNo],["Mode",p=><Bdg c={p.mode} color="blue"/>],["Amount",p=><span style={{fontWeight:800,color:C.green,fontFamily:"'IBM Plex Mono',monospace"}}>{fmtN(p.amount)}</span>,true]],empty:"No receipts."},{bg:C.red,title:`💸 Expenses — ${fmtD(date)}`,rows:exp,cols:[["Category",e=>e.category],["Description",e=>e.desc||"—"],["Amount",e=><span style={{fontWeight:800,color:C.red,fontFamily:"'IBM Plex Mono',monospace"}}>{fmtN(e.amount)}</span>,true]],empty:"No expenses."}].map(({bg,title,rows,cols,empty})=>(
        <div key={title} style={{background:C.white,border:`1px solid ${C.bdr}`,borderRadius:8,overflow:"hidden"}}>
          <div style={{background:bg,padding:"8px 13px"}}><span style={{color:"#fff",fontWeight:700,fontSize:12}}>{title}</span></div>
          <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
            <thead><tr>{cols.map(([h,,r])=><TH key={h} c={h} r={!!r}/>)}</tr></thead>
            <tbody>
              {rows.map((row,i)=><tr key={row.id} className="tr" style={{background:i%2?C.str:C.white}}>
                {cols.map(([h,fn,r])=><TD key={h} c={fn(row)} r={!!r}/>)}
              </tr>)}
              {!rows.length&&<tr><td colSpan={cols.length} style={{textAlign:"center",padding:20,color:C.txMt,fontSize:12}}>{empty}</td></tr>}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  </div>;
};

const ExpenseEntry = ({expenses,onAdd,onDel}) => {
  const [f,setF]=useState({date:tod(),category:EXP_CATS[0],amount:"",desc:"",by:""});
  const s=k=>e=>setF(p=>({...p,[k]:e.target.value}));
  const add=()=>{if(!f.amount){alert("Enter amount.");return;}onAdd({...f,id:gid(),amount:Number(f.amount)});setF(p=>({...p,amount:"",desc:""}));};
  return <div>
    <div style={{background:C.white,borderRadius:8,border:`1px solid ${C.bdr}`,padding:"13px 15px",marginBottom:13}}>
      <p style={{fontWeight:700,fontSize:13,margin:"0 0 11px"}}>➕ New Expense</p>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr 1fr",gap:"9px 13px",alignItems:"end"}}>
        <Fd label="Date"><I v={f.date} on={s("date")} type="date"/></Fd>
        <Fd label="Category"><Sl v={f.category} on={s("category")} opts={EXP_CATS}/></Fd>
        <Fd label="Amount (₹)"><I v={f.amount} on={s("amount")} type="number" ph="0"/></Fd>
        <Fd label="Description"><I v={f.desc} on={s("desc")} ph="Details"/></Fd>
        <Fd label="Added By"><div style={{display:"flex",gap:6}}><I v={f.by} on={s("by")} ph="Staff"/><Bt c="Add" on={add}/></div></Fd>
      </div>
    </div>
    <TW><table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
      <thead><tr>{[["Date"],["Category"],["Description"],["Added By"],["Amount","r"],[""]].map(([h,a])=><TH key={h} c={h} r={a==="r"}/>)}</tr></thead>
      <tbody>
        {[...(expenses||[])].reverse().map((e,i)=><tr key={e.id} className="tr" style={{background:i%2?C.str:C.white}}>
          <TD c={fmtD(e.date)}/><TD c={e.category}/><TD c={e.desc||"—"}/><TD c={e.addedBy||e.by||"—"}/>
          <TD c={<span style={{fontWeight:800,color:C.red,fontFamily:"'IBM Plex Mono',monospace"}}>{fmt(e.amount)}</span>} r/>
          <TD c={<Bt c="🗑" on={()=>onDel(e.id)} v="danger" sm/>}/>
        </tr>)}
        {!(expenses||[]).length&&<tr><td colSpan={6} style={{textAlign:"center",padding:24,color:C.txMt}}>No expenses yet.</td></tr>}
      </tbody>
    </table></TW>
  </div>;
};

/* ═══════════════════════════════════════════════════════════════
   FEATURES — Setup, SMS, Users, History, Backup, Tally
═══════════════════════════════════════════════════════════════ */
const GenSetup = ({settings,onSave}) => {
  const [f,setF]=useState(settings||DEF_SETTINGS);
  const sC=k=>e=>setF(p=>({...p,company:{...p.company,[k]:e.target.value}}));
  const sR=k=>e=>setF(p=>({...p,[k]:e.target.value}));
  return <div>
    <div style={{background:C.white,borderRadius:8,border:`1px solid ${C.bdr}`,padding:"14px 18px",marginBottom:13}}>
      <SB t="Company Information" icon="🏢"/>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"9px 15px"}}>
        <Fd label="Company Name"><I v={f.company.name} on={sC("name")} ph="Company name"/></Fd>
        <Fd label="Branch"><I v={f.company.branch} on={sC("branch")} ph="Branch"/></Fd>
        <Fd label="State"><I v={f.company.state} on={sC("state")} ph="State"/></Fd>
        <Fd label="City"><I v={f.company.city} on={sC("city")} ph="City"/></Fd>
        <Fd label="Phone"><I v={f.company.phone} on={sC("phone")} ph="Phone"/></Fd>
        <Fd label="Email"><I v={f.company.email} on={sC("email")} ph="Email"/></Fd>
        <Fd label="Financial Year"><Sl v={f.company.fy} on={sC("fy")} opts={FY}/></Fd>
        <Fd label="HP No Prefix"><I v={f.company.hpPrefix} on={sC("hpPrefix")} ph="A"/></Fd>
        <Fd label="Address" span="3"><I v={f.company.address} on={sC("address")} ph="Full address" rows={2}/></Fd>
      </div>
      <SB t="Voucher Settings" icon="🧾"/>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"9px 15px"}}>
        <Fd label="Receipt Prefix"><I v={f.receiptPrefix} on={sR("receiptPrefix")} ph="RCP"/></Fd>
        <Fd label="Next Receipt No"><I v={f.nextRcptNo} on={sR("nextRcptNo")} type="number"/></Fd>
        <Fd label="Late Charge/Day (₹)"><I v={f.latePerDay} on={sR("latePerDay")} type="number" ph="2"/></Fd>
      </div>
    </div>
    <div style={{display:"flex",justifyContent:"flex-end"}}><Bt c="💾 Save Settings" on={()=>onSave(f)}/></div>
  </div>;
};

const SmsPage = ({settings,onSave}) => {
  const [api,setApi]=useState(settings?.smsApi||"");
  const [tpl,setTpl]=useState(settings?.smsTpl||DEF_SETTINGS.smsTpl);
  const [auto,setAuto]=useState(!!settings?.autoSms);
  const prev=tpl.replace("{name}","Rajan S").replace("{emi}","4200").replace("{date}","28 May 2026").replace("{company}",settings?.company?.name||APP);
  return <div>
    <div style={{background:C.white,borderRadius:8,border:`1px solid ${C.bdr}`,padding:"14px 18px",marginBottom:13}}>
      <SB t="SMS Configuration" icon="📱"/>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"11px 18px"}}>
        <Fd label="SMS API Key"><I v={api} on={e=>setApi(e.target.value)} ph="API key"/></Fd>
        <Fd label="Sender ID"><I ph="FINANCE"/></Fd>
        <Fd label="Due Reminder Template" span="2"><I v={tpl} on={e=>setTpl(e.target.value)} rows={3} ph="Use {name},{emi},{date},{company}"/></Fd>
      </div>
      <div style={{background:"#F0FDF4",border:`1px solid ${C.gLt}`,borderRadius:8,padding:"11px 15px",marginTop:11}}>
        <p style={{fontSize:10,fontWeight:700,color:C.green,margin:"0 0 5px",textTransform:"uppercase"}}>Preview</p>
        <p style={{fontSize:13,color:C.tx,margin:0}}>{prev}</p>
      </div>
      <SB t="Auto SMS" icon="⚡"/>
      <label style={{display:"flex",alignItems:"center",gap:10,fontSize:13,cursor:"pointer"}}>
        <input type="checkbox" checked={auto} onChange={e=>setAuto(e.target.checked)} style={{accentColor:C.amber,width:16,height:16}}/>
        Enable Auto SMS 3 days before due date
      </label>
    </div>
    <div style={{display:"flex",justifyContent:"flex-end"}}><Bt c="💾 Save SMS Settings" on={()=>onSave({smsApi:api,smsTpl:tpl,autoSms:auto})}/></div>
  </div>;
};

const UserMgmt = ({users,onSave}) => {
  const [show,setShow]=useState(false),[edit,setEdit]=useState(null);
  const [f,setF]=useState({username:"",password:"",name:"",role:"staff",active:true});
  const s=k=>e=>setF(p=>({...p,[k]:e.target.type==="checkbox"?e.target.checked:e.target.value}));
  const openAdd=()=>{setF({username:"",password:"",name:"",role:"staff",active:true});setEdit(null);setShow(true);};
  const openEdit=u=>{setF({...u});setEdit(u);setShow(true);};
  const save=()=>{
    if(!f.username||!f.password||!f.name){alert("All fields required.");return;}
    onSave(edit?users.map(u=>u.id===edit.id?{...u,...f}:u):[...users,{...f,id:gid()}]);setShow(false);
  };
  return <div>
    <div style={{display:"flex",justifyContent:"flex-end",marginBottom:11}}><Bt c="+ Add User" on={openAdd}/></div>
    <TW><table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
      <thead><tr>{[["Name"],["Username"],["Role","ct"],["Status","ct"],["Permissions"],["Actions"]].map(([h,a])=><TH key={h} c={h} ct={a==="ct"}/>)}</tr></thead>
      <tbody>{users.map((u,i)=><tr key={u.id} className="tr" style={{background:i%2?C.str:C.white}}>
        <TD c={u.name} bold/><TD c={u.username} mn/>
        <TD c={<Bdg c={u.role} color={u.role==="admin"?"red":u.role==="manager"?"amber":u.role==="agent"?"blue":"green"}/>} ct/>
        <TD c={<Bdg c={u.active?"Active":"Inactive"} color={u.active?"green":""}/>} ct/>
        <TD c={<span style={{fontSize:10,color:C.txMt}}>{u.role==="admin"?"Full Access":u.role==="manager"?"View+Edit+Reports":u.role==="agent"?"Receipt Only":"View+Edit"}</span>}/>
        <TD c={<div style={{display:"flex",gap:5}}><Bt c="Edit" on={()=>openEdit(u)} sm/>{u.id!=="u1"&&<Bt c="Del" on={()=>onSave(users.filter(x=>x.id!==u.id))} v="danger" sm/>}</div>}/>
      </tr>)}</tbody>
    </table></TW>
    {show&&<Mo title={edit?"Edit User":"New User"} onClose={()=>setShow(false)} width={440}
      footer={<><Bt c="Cancel" on={()=>setShow(false)} v="outline"/><Bt c="Save" on={save}/></>}>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"10px 15px"}}>
        <Fd label="Full Name" span="2"><I v={f.name} on={s("name")} ph="Full name"/></Fd>
        <Fd label="Username"><I v={f.username} on={s("username")} ph="Username"/></Fd>
        <Fd label="Password"><I v={f.password} on={s("password")} type="password" ph="Password"/></Fd>
        <Fd label="Role"><Sl v={f.role} on={s("role")} opts={ROLES}/></Fd>
        <Fd label="Status"><label style={{display:"flex",alignItems:"center",gap:8,fontSize:12,cursor:"pointer",marginTop:6}}>
          <input type="checkbox" checked={!!f.active} onChange={s("active")} style={{accentColor:C.amber,width:15,height:15}}/>Active Account
        </label></Fd>
      </div>
    </Mo>}
  </div>;
};

const Audit = ({logs}) => <TW>
  <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
    <thead><tr>{[["Timestamp"],["Action","ct"],["Entity"],["Details"],["User"]].map(([h,a])=><TH key={h} c={h} ct={a==="ct"}/>)}</tr></thead>
    <tbody>
      {[...(logs||[])].reverse().map((l,i)=><tr key={l.id} className="tr" style={{background:i%2?C.str:C.white}}>
        <TD c={new Date(l.ts).toLocaleString("en-IN")} sm mn/>
        <TD c={<Bdg c={l.action} color={l.action==="DELETE"?"red":l.action==="PAYMENT"?"green":l.action==="SETTLEMENT"?"purple":l.action==="EDIT"?"amber":"blue"}/>} ct/>
        <TD c={l.entity}/><TD c={l.details}/><TD c={l.user}/>
      </tr>)}
      {!(logs||[]).length&&<tr><td colSpan={5} style={{textAlign:"center",padding:32,color:C.txMt}}>No audit logs.</td></tr>}
    </tbody>
  </table>
</TW>;

const BackupPage = ({customers,expenses,users,settings,onRestore}) => {
  const [txt,setTxt]=useState(""),[msg,setMsg]=useState(""),[tab,setTab]=useState("export");
  const showMsg=m=>{setMsg(m);setTimeout(()=>setMsg(""),3500);};
  const doExp=()=>{
    const d=JSON.stringify({customers,expenses,users,settings,version:VER,exportedAt:new Date().toISOString()},null,2);
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([d],{type:"application/json"}));
    a.download=`projectfree-backup-${tod()}.json`;a.click();showMsg("✅ Backup exported!");
  };
  const doImp=()=>{
    try{
      const d=JSON.parse(txt);
      if(!d.customers){showMsg("❌ Invalid backup.");return;}
      if(window.confirm(`Import ${d.customers.length} records?`)){onRestore(d);setTxt("");showMsg(`✅ Imported ${d.customers.length} customers.`);}
    }catch{showMsg("❌ Invalid JSON.");}
  };
  const stats=[["Customers",customers.length,"blue"],["Payments",customers.reduce((s,c)=>s+(c.payments||[]).length,0),"green"],["Expenses",(expenses||[]).length,"red"],["Users",(users||[]).length,"amber"]];
  return <div>
    {msg&&<div style={{background:msg.startsWith("✅")?C.gLt:C.rLt,color:msg.startsWith("✅")?"#065F46":"#991B1B",padding:"10px 13px",borderRadius:8,marginBottom:13,fontWeight:700,fontSize:13}}>{msg}</div>}
    <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:11,marginBottom:14}}>
      {stats.map(([l,v,c])=><SC key={l} label={l} value={v} color={C[c]||C.blue}/>)}
    </div>
    <div style={{display:"flex",gap:9,marginBottom:0}}>
      {["export","import"].map(t=><button key={t} onClick={()=>setTab(t)}
        style={{padding:"7px 18px",border:`2px solid ${tab===t?C.amber:C.bdr}`,borderBottom:"none",
          borderRadius:"8px 8px 0 0",background:tab===t?C.white:"#EBF0F6",fontWeight:700,fontSize:12,
          cursor:"pointer",color:tab===t?C.amber:C.txMt,fontFamily:"inherit"}}>
        {t==="export"?"📤 Export Backup":"📥 Import Backup"}
      </button>)}
    </div>
    <div style={{background:C.white,border:`1px solid ${C.bdr}`,borderRadius:"0 8px 8px 8px",padding:"18px 22px"}}>
      {tab==="export"?(
        <div>
          <p style={{fontSize:13,color:C.txMt,marginBottom:14}}>Export all data as JSON. Store safely for disaster recovery.</p>
          <Bt c="⬇️ Download Backup" on={doExp} v="success" sx={{padding:"9px 22px"}}/>
        </div>
      ):(
        <div>
          <p style={{fontSize:13,color:C.txMt,marginBottom:11}}>Paste JSON from a backup file to restore. Records will be merged.</p>
          <I v={txt} on={e=>setTxt(e.target.value)} ph="Paste backup JSON here..." rows={7} sx={{marginBottom:11,fontFamily:"'IBM Plex Mono',monospace",fontSize:11}}/>
          <Bt c="⬆️ Import & Restore" on={doImp} dis={!txt} v="success" sx={{padding:"9px 22px"}}/>
        </div>
      )}
    </div>
  </div>;
};

const TallyPage = () => <div style={{background:C.white,borderRadius:8,border:`1px solid ${C.bdr}`,padding:"16px 20px"}}>
  <SB t="Tally Updation / Integration" icon="📊"/>
  <p style={{fontSize:13,color:C.txMt,marginBottom:14}}>Transfer accounting entries to Tally ERP 9 / TallyPrime.</p>
  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"11px 18px",marginBottom:14}}>
    <Fd label="Tally Server IP"><I ph="localhost"/></Fd>
    <Fd label="Tally Port"><I ph="9000"/></Fd>
    <Fd label="Company Name in Tally"><I ph="Exact company name in Tally"/></Fd>
    <Fd label="Financial Year"><Sl v="2026-2027" opts={FY}/></Fd>
  </div>
  <div style={{display:"flex",gap:10}}>
    <Bt c="🔗 Test Connection" v="info"/><Bt c="📤 Export to Tally" v="success"/><Bt c="📋 View Log" v="secondary"/>
  </div>
  <div style={{background:"#FFF7ED",border:"1px solid #FED7AA",borderRadius:8,padding:"11px 14px",marginTop:14}}>
    <p style={{fontSize:12,fontWeight:700,color:"#92400E",margin:"0 0 4px"}}>⚠ Note</p>
    <p style={{fontSize:12,color:"#92400E",margin:0}}>Ensure Tally is open with Tally Gateway Server running on port 9000 before transferring data.</p>
  </div>
</div>;

const MstrPage = ({title,items,onSave}) => {
  const [v,setV]=useState(""),[list,setList]=useState(items||[]);
  const add=()=>{if(!v.trim())return;const n=[...list,{id:gid(),name:v.trim()}];setList(n);onSave(n);setV("");};
  const del=id=>{const n=list.filter(x=>x.id!==id);setList(n);onSave(n);};
  return <div>
    <div style={{display:"flex",gap:9,marginBottom:14}}>
      <I v={v} on={e=>setV(e.target.value)} ph={`New ${title}...`} sx={{width:300}}
        onKeyDown={e=>e.key==="Enter"&&add()}/>
      <Bt c={`+ Add`} on={add}/>
    </div>
    <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
      {list.map(i=><div key={i.id} style={{background:C.white,border:`1px solid ${C.bdr}`,borderRadius:6,
        padding:"5px 12px",fontSize:12,display:"flex",alignItems:"center",gap:8,fontWeight:600}}>
        {i.name}
        <button onClick={()=>del(i.id)} style={{background:"none",border:"none",color:C.red,cursor:"pointer",fontSize:15,lineHeight:1}}>×</button>
      </div>)}
      {!list.length&&<p style={{color:C.txMt,fontSize:12}}>No {title.toLowerCase()} entries.</p>}
    </div>
  </div>;
};

const Placeholder = ({icon,title,desc}) => <div style={{textAlign:"center",padding:"60px 0",background:C.white,
  borderRadius:8,border:`2px dashed ${C.bdr}`}}>
  <p style={{fontSize:38,marginBottom:11}}>{icon}</p>
  <p style={{fontWeight:700,fontSize:14,color:C.tx}}>{title}</p>
  <p style={{fontSize:12,color:C.txMt,marginTop:7}}>{desc}</p>
</div>;

/* ═══════════════════════════════════════════════════════════════
   VOUCHER ENTRY — from screenshot (Image 6)
   F4=Contra, F5=Payment, F6=Receipt, F7=Journal, F8=Sales, F9=Purchase, F10=Memo
═══════════════════════════════════════════════════════════════ */
const VCH_TYPES = {F4:"Contra",F5:"Payment",F6:"Receipt",F7:"Journal",F8:"Sales",F9:"Purchase",F10:"Memo"};
const VCH_COLORS = {Contra:"#7C3AED",Payment:"#B91C1C",Receipt:"#15803D",Journal:"#D97706",Sales:"#0891B2",Purchase:"#9D174D",Memo:"#374151"};

const VoucherEntry = ({addLog}) => {
  const [vchType,setVchType] = useState("Receipt");
  const [vchNo,setVchNo] = useState("2");
  const [date,setDate] = useState(tod());
  const [narration,setNarration] = useState("");
  const [entries,setEntries] = useState([{id:gid(),type:"Cr",particulars:"",credit:"",debit:""}]);
  const [saved,setSaved] = useState([]);
  const [msg,setMsg] = useState("");

  useEffect(()=>{
    const h=e=>{
      const k=e.key;
      if(VCH_TYPES[k]){e.preventDefault();setVchType(VCH_TYPES[k]);}
    };
    window.addEventListener("keydown",h);return()=>window.removeEventListener("keydown",h);
  },[]);

  const addRow = ()=>setEntries(p=>[...p,{id:gid(),type:"Dr",particulars:"",credit:"",debit:""}]);
  const delRow = id=>setEntries(p=>p.filter(r=>r.id!==id));
  const updRow = (id,k,v)=>setEntries(p=>p.map(r=>r.id===id?{...r,[k]:v}:r));
  const totCr=entries.reduce((s,r)=>s+Number(r.credit||0),0);
  const totDr=entries.reduce((s,r)=>s+Number(r.debit||0),0);
  const balanced=Math.abs(totCr-totDr)<0.01;

  const save=()=>{
    if(!entries.some(e=>e.particulars)){setMsg("⚠ Add at least one particulars entry.");return;}
    if(!balanced){setMsg("⚠ Debit and Credit totals must balance.");return;}
    const vch={id:gid(),vchType,vchNo,date,narration,entries,totCr,totDr,savedAt:new Date().toISOString()};
    setSaved(p=>[vch,...p]);
    setVchNo(n=>String(Number(n)+1));
    setEntries([{id:gid(),type:"Cr",particulars:"",credit:"",debit:""}]);
    setNarration("");
    setMsg("✅ Voucher saved!");
    if(addLog)addLog({action:"VOUCHER",entity:"Accounts",entityId:vch.id,details:`${vchType} Vch #${vchNo} — ${fmt(totCr)}`});
    setTimeout(()=>setMsg(""),3000);
  };

  const thSt={padding:"7px 10px",background:"#E8EEF5",color:C.txM,fontWeight:700,fontSize:10,textTransform:"uppercase",
    letterSpacing:".05em",borderBottom:`2px solid ${C.bdr}`,fontFamily:"'IBM Plex Mono',monospace"};
  const tdSt={padding:"5px 8px",borderBottom:`1px solid ${C.bdr}`};

  return (
    <div>
      {/* Voucher type tabs — exact layout from screenshot */}
      <div style={{background:"#FFF7ED",borderRadius:8,border:`1px solid #FED7AA`,padding:"10px 14px",marginBottom:12}}>
        <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
          {Object.entries(VCH_TYPES).map(([k,t])=>(
            <button key={k} onClick={()=>setVchType(t)}
              style={{padding:"5px 14px",borderRadius:5,border:`1.5px solid ${vchType===t?VCH_COLORS[t]:C.bdr}`,
                background:vchType===t?VCH_COLORS[t]:"#fff",color:vchType===t?"#fff":C.txM,
                fontWeight:700,fontSize:11,cursor:"pointer",fontFamily:"'IBM Plex Mono',monospace"}}>
              {k}-{t}
            </button>
          ))}
        </div>
      </div>

      {/* Main voucher form */}
      <div style={{background:vchType==="Receipt"?"#FFF8E8":vchType==="Payment"?"#FFF0F0":vchType==="Journal"?"#FFFBEA":"#F8FAFF",
        border:`2px solid ${VCH_COLORS[vchType]}33`,borderRadius:8,padding:"14px 18px"}}>

        {/* Header bar */}
        <div style={{background:VCH_COLORS[vchType],borderRadius:5,padding:"7px 14px",marginBottom:14,
          display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <span style={{color:"#fff",fontWeight:800,fontSize:13,fontFamily:"'IBM Plex Mono',monospace"}}>VOUCHER ENTRY</span>
          <span style={{color:"rgba(255,255,255,.6)",fontSize:11}}>Express Finance System</span>
        </div>

        {/* Top row: Vch Type / Vch No / Date */}
        <div style={{display:"grid",gridTemplateColumns:"auto 200px auto 100px auto 150px",gap:"6px 12px",alignItems:"center",marginBottom:12}}>
          <span style={{fontSize:11,fontWeight:700}}>Vch Type</span>
          <div style={{display:"flex",alignItems:"center",gap:6}}>
            <span style={{fontWeight:700,color:VCH_COLORS[vchType],fontSize:13}}>{vchType}</span>
          </div>
          <span style={{fontSize:11,fontWeight:700}}>Vch No</span>
          <I v={vchNo} on={e=>setVchNo(e.target.value)} sx={{fontFamily:"'IBM Plex Mono',monospace",fontWeight:700}}/>
          <span style={{fontSize:11,fontWeight:700}}>Date</span>
          <I v={date} on={e=>setDate(e.target.value)} type="date"/>
        </div>

        {/* Entries table */}
        <div style={{overflowX:"auto",borderRadius:6,border:`1px solid ${C.bdr}`,background:C.white,marginBottom:10}}>
          <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
            <thead>
              <tr>
                <th style={{...thSt,width:60}}>Type</th>
                <th style={{...thSt}}>Particulars</th>
                <th style={{...thSt,width:160,textAlign:"right"}}>Credit</th>
                <th style={{...thSt,width:160,textAlign:"right"}}>Debit</th>
                <th style={{...thSt,width:40}}></th>
              </tr>
            </thead>
            <tbody>
              {entries.map((row,i)=>(
                <tr key={row.id} style={{background:i%2?C.str:C.white}}>
                  <td style={tdSt}>
                    <select value={row.type} onChange={e=>updRow(row.id,"type",e.target.value)}
                      style={{padding:"4px 6px",border:`1.5px solid ${C.bdr}`,borderRadius:4,fontSize:11,
                        fontWeight:700,color:row.type==="Cr"?C.green:C.red,background:"transparent",fontFamily:"'IBM Plex Mono',monospace"}}>
                      <option>Cr</option><option>Dr</option>
                    </select>
                  </td>
                  <td style={tdSt}>
                    <input value={row.particulars} onChange={e=>updRow(row.id,"particulars",e.target.value)}
                      placeholder="Account name / particulars..."
                      style={{width:"100%",border:`1.5px solid ${C.bdr}`,borderRadius:4,padding:"5px 8px",fontSize:12,outline:"none",fontFamily:"inherit"}}/>
                  </td>
                  <td style={{...tdSt,textAlign:"right"}}>
                    <input value={row.credit} onChange={e=>updRow(row.id,"credit",e.target.value)} type="number"
                      placeholder="0.00"
                      style={{width:"100%",border:`1.5px solid ${row.credit?C.green:C.bdr}`,borderRadius:4,padding:"5px 8px",fontSize:12,
                        textAlign:"right",outline:"none",fontFamily:"'IBM Plex Mono',monospace",
                        color:row.credit?C.green:C.tx}}/>
                  </td>
                  <td style={{...tdSt,textAlign:"right"}}>
                    <input value={row.debit} onChange={e=>updRow(row.id,"debit",e.target.value)} type="number"
                      placeholder="0.00"
                      style={{width:"100%",border:`1.5px solid ${row.debit?C.red:C.bdr}`,borderRadius:4,padding:"5px 8px",fontSize:12,
                        textAlign:"right",outline:"none",fontFamily:"'IBM Plex Mono',monospace",
                        color:row.debit?C.red:C.tx}}/>
                  </td>
                  <td style={tdSt}>
                    <button onClick={()=>delRow(row.id)} style={{background:"none",border:"none",color:C.red,cursor:"pointer",fontSize:16,lineHeight:1}}>×</button>
                  </td>
                </tr>
              ))}
              {/* Totals row */}
              <tr style={{background:"#E8EEF5",fontWeight:800}}>
                <td colSpan={2} style={{...tdSt,fontSize:11,fontWeight:700,color:C.txM}}>
                  <button onClick={addRow} style={{border:`1px dashed ${C.amber}`,background:"rgba(255,214,0,.1)",color:C.amber,
                    borderRadius:4,padding:"3px 10px",fontSize:11,fontWeight:700,cursor:"pointer"}}>+ Add Row</button>
                </td>
                <td style={{...tdSt,textAlign:"right",color:C.green,fontSize:13,fontFamily:"'IBM Plex Mono',monospace"}}>{fmtN(totCr)}</td>
                <td style={{...tdSt,textAlign:"right",color:C.red,fontSize:13,fontFamily:"'IBM Plex Mono',monospace"}}>{fmtN(totDr)}</td>
                <td style={tdSt}/>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Balance indicator */}
        {!balanced&&<div style={{background:C.rLt,border:`1px solid ${C.red}`,borderRadius:6,padding:"7px 12px",marginBottom:10,
          fontSize:12,fontWeight:700,color:C.red}}>
          ⚠ Not balanced — Difference: {fmtN(Math.abs(totCr-totDr))} &nbsp;
          {totCr>totDr?"(Credit exceeds Debit)":"(Debit exceeds Credit)"}
        </div>}
        {balanced&&(totCr>0||totDr>0)&&<div style={{background:C.gLt,border:`1px solid ${C.green}`,borderRadius:6,padding:"7px 12px",marginBottom:10,
          fontSize:12,fontWeight:700,color:C.green}}>✅ Balanced — {vchType} of {fmt(totCr||totDr)}</div>}

        {/* Narration */}
        <div style={{marginBottom:12}}>
          <Lb c="Narration"/>
          <I v={narration} on={e=>setNarration(e.target.value)} ph="Enter narration / description for this voucher..." rows={2}/>
        </div>

        {/* Carry Voucher + Save */}
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <label style={{display:"flex",alignItems:"center",gap:7,fontSize:12,cursor:"pointer"}}>
            <input type="checkbox" style={{accentColor:C.amber,width:14,height:14}}/>
            Carry Voucher
          </label>
          <div style={{display:"flex",gap:8}}>
            {msg&&<span style={{fontSize:12,fontWeight:700,color:msg.startsWith("✅")?C.green:C.red,alignSelf:"center"}}>{msg}</span>}
            <Bt c="💾 Save" on={save} v="success" dis={!balanced||(totCr===0&&totDr===0)} sx={{padding:"6px 22px"}}/>
          </div>
        </div>
      </div>

      {/* Saved vouchers */}
      {saved.length>0&&(
        <div style={{marginTop:14}}>
          <SB t="Saved Vouchers (this session)" icon="📄"/>
          <TW>
            <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
              <thead><tr>
                {["Vch No","Type","Date","Entries","Amount","Narration"].map(h=><TH key={h} c={h}/>)}
              </tr></thead>
              <tbody>
                {saved.map((v,i)=><tr key={v.id} className="tr" style={{background:i%2?C.str:C.white}}>
                  <TD c={<span style={{fontFamily:"'IBM Plex Mono',monospace",fontWeight:700}}>{v.vchNo}</span>}/>
                  <TD c={<span style={{fontWeight:700,color:VCH_COLORS[v.vchType]}}>{v.vchType}</span>}/>
                  <TD c={fmtD(v.date)}/>
                  <TD c={v.entries.length+" rows"}/>
                  <TD c={<span style={{fontFamily:"'IBM Plex Mono',monospace",fontWeight:700,color:C.green}}>{fmt(v.totCr)}</span>}/>
                  <TD c={v.narration||"—"}/>
                </tr>)}
              </tbody>
            </table>
          </TW>
        </div>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════
   HP PARTY HISTORY — from screenshot (Image 7)
   Lookup by A/c No → shows complete payment history
═══════════════════════════════════════════════════════════════ */
const HpPartyHistory = ({customers}) => {
  const [acNo,setAcNo] = useState("");
  const [sel,setSel] = useState(null);
  const [sRes,setSRes] = useState([]);

  useEffect(()=>{
    if(!acNo){setSRes([]);return;}
    const q=acNo.toLowerCase();
    setSRes(customers.filter(c=>[c.hpNumber,c.regNumber,c.customerName,c.mobile].some(v=>v?.toLowerCase().includes(q))).slice(0,8));
  },[acNo,customers]);

  const pick=c=>{setSel(c);setAcNo(c.hpNumber);setSRes([]);};

  const totPaid=sel?(sel.payments||[]).reduce((s,p)=>s+Number(p.amount||0),0):0;
  const totEmi=sel?(sel.payments||[]).reduce((s,p)=>s+Number(p.emiAmount||0),0):0;
  const totFine=sel?(sel.payments||[]).reduce((s,p)=>s+Number(p.lateCharge||0),0):0;

  return (
    <div>
      {/* Search panel */}
      <div style={{background:C.white,borderRadius:8,border:`1px solid ${C.bdr}`,padding:"14px 18px",marginBottom:13}}>
        <div style={{display:"flex",alignItems:"center",gap:14,marginBottom:4}}>
          <div style={{background:C.hdr,borderRadius:5,padding:"6px 14px"}}>
            <span style={{color:"#fff",fontWeight:800,fontSize:13,fontFamily:"'IBM Plex Mono',monospace"}}>HP PARTY HISTORY</span>
          </div>
          <span style={{color:C.txMt,fontSize:12}}>(F8)</span>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"auto 280px auto 1fr",gap:"6px 14px",alignItems:"center",marginTop:12,position:"relative"}}>
          <span style={{fontWeight:700,fontSize:12}}>A/c No</span>
          <div style={{position:"relative"}}>
            <I v={acNo} on={e=>setAcNo(e.target.value)} ph="HP No / Name / Mobile..."/>
            {sRes.length>0&&(
              <div style={{position:"absolute",top:"100%",left:0,right:0,background:C.white,
                border:`1px solid ${C.bdr}`,borderRadius:"0 0 8px 8px",zIndex:200,boxShadow:"0 8px 24px rgba(0,0,0,.15)"}}>
                {sRes.map(c=>(
                  <div key={c.id} onClick={()=>pick(c)}
                    style={{padding:"9px 13px",cursor:"pointer",borderBottom:"1px solid #EEF2F7"}}
                    onMouseEnter={e=>e.currentTarget.style.background=C.hov}
                    onMouseLeave={e=>e.currentTarget.style.background=C.white}>
                    <p style={{margin:0,fontWeight:700,fontSize:12}}>{c.customerName}
                      <span style={{color:C.amber,fontFamily:"'IBM Plex Mono',monospace",marginLeft:8}}>#{c.hpNumber}</span></p>
                    <p style={{margin:0,fontSize:10,color:C.txMt}}>{c.mobile} · {c.regNumber} · {c.vehicleModel}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
          <span style={{fontWeight:700,fontSize:12}}>Regn No</span>
          <I v={sel?.regNumber||""} ro sx={{fontFamily:"'IBM Plex Mono',monospace"}}/>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"auto 1fr",gap:"6px 14px",alignItems:"center",marginTop:8}}>
          <span style={{fontWeight:700,fontSize:12}}>Name</span>
          <I v={sel?.customerName||""} ro sx={{fontWeight:700}}/>
        </div>
      </div>

      {sel?(
        <div>
          {/* Summary cards */}
          <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:10,marginBottom:13}}>
            <SC label="Loan Amount" value={fmt(sel.loanAmount)} color={C.blue} icon="💰"/>
            <SC label="Loan Date" value={fmtD(sel.loanDate)} color={C.purple} icon="📅"/>
            <SC label="Total EMIs" value={sel.installments||"—"} color={C.amber} icon="📋"/>
            <SC label="Paid EMIs" value={(sel.payments||[]).length} color={C.green} icon="✅"/>
            <SC label="Pending EMIs" value={Math.max(0,Number(sel.installments||0)-(sel.payments||[]).length)} color={C.red} icon="⏳"/>
          </div>

          {/* Financial summary */}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:13,marginBottom:13}}>
            <div style={{background:C.rcBg,border:`1.5px solid ${C.rcBdr}`,borderRadius:8,padding:"13px 17px"}}>
              <p style={{fontWeight:700,fontSize:12,margin:"0 0 10px",color:"#0D4D2C"}}>💰 Payment Summary</p>
              {[["Total EMI Collected",fmt(totEmi),C.green],["Late Fine Collected",fmt(totFine),C.red],
                ["Hand Loan / Misc",fmt(totPaid-totEmi-totFine),C.blue],
                ["Grand Total Collected",fmt(totPaid),C.green]].map(([l,v,c])=>(
                <div key={l} style={{display:"flex",justifyContent:"space-between",padding:"5px 0",borderBottom:"1px solid rgba(46,125,82,.2)"}}>
                  <span style={{fontSize:12,color:"rgba(0,0,0,.55)"}}>{l}</span>
                  <span style={{fontWeight:800,color:c,fontFamily:"'IBM Plex Mono',monospace"}}>{v}</span>
                </div>
              ))}
            </div>
            <div style={{background:C.white,border:`1px solid ${C.bdr}`,borderRadius:8,padding:"13px 17px"}}>
              <p style={{fontWeight:700,fontSize:12,margin:"0 0 10px"}}>🚗 Vehicle / Loan Info</p>
              {[["Vehicle",sel.vehicleModel||"—"],["Reg No",sel.regNumber||"—"],["Engine No",sel.engineNumber||"—"],
                ["Guarantor",sel.guarantorName||"—"],["Status",sel.status||"—"],["Next Due",fmtD(sel.nextDueDate)]].map(([l,v])=>(
                <div key={l} style={{display:"flex",justifyContent:"space-between",padding:"5px 0",borderBottom:"1px solid #EEF2F7",fontSize:12}}>
                  <span style={{color:C.txMt}}>{l}</span>
                  <span style={{fontWeight:700}}>{v}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Full payment history */}
          <SB t="Complete Payment History" icon="🧾"/>
          <TW>
            <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
              <thead><tr>
                {["#","Receipt No","Date","EMI Amt","Late Fine","Hand Loan","Total","Mode","Collector","Late Days"].map((h,i)=>(
                  <TH key={h} c={h} r={[3,4,5,6].includes(i)} ct={i===9}/>
                ))}
              </tr></thead>
              <tbody>
                {!(sel.payments||[]).length&&<tr><td colSpan={10} style={{textAlign:"center",padding:32,color:C.txMt}}>No payment history found.</td></tr>}
                {(sel.payments||[]).map((p,i)=>(
                  <tr key={p.id} className="tr" style={{background:i%2?C.str:C.white}}>
                    <TD c={i+1} mn/>
                    <TD c={<span style={{color:C.amber,fontWeight:800,fontFamily:"'IBM Plex Mono',monospace"}}>{p.rcptNo}</span>}/>
                    <TD c={fmtD(p.date)}/>
                    <TD c={fmtN(p.emiAmount||0)} r mn/>
                    <TD c={p.lateCharge>0?<span style={{color:C.red}}>{fmtN(p.lateCharge)}</span>:"—"} r mn/>
                    <TD c={p.handLoan>0?fmtN(p.handLoan):"—"} r mn/>
                    <TD c={<span style={{fontWeight:800,color:C.green,fontFamily:"'IBM Plex Mono',monospace"}}>{fmtN(p.amount)}</span>} r/>
                    <TD c={<Bdg c={p.mode||"Cash"} color="blue"/>}/>
                    <TD c={p.collector||"—"}/>
                    <TD c={p.lateDays>0?<Bdg c={`${p.lateDays}d`} color="red"/>:<Bdg c="On time" color="green"/>} ct/>
                  </tr>
                ))}
                {(sel.payments||[]).length>0&&(
                  <tr style={{background:"#E8EEF5",fontWeight:800}}>
                    <td colSpan={3} style={{padding:"8px 9px",fontSize:12,fontWeight:700,color:C.txM}}>TOTAL</td>
                    <td style={{padding:"8px 9px",textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",fontWeight:800,color:C.green}}>{fmtN(totEmi)}</td>
                    <td style={{padding:"8px 9px",textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",fontWeight:800,color:C.red}}>{fmtN(totFine)}</td>
                    <td colSpan={1} style={{padding:"8px 9px"}}/>
                    <td style={{padding:"8px 9px",textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",fontWeight:800,color:C.green,fontSize:13}}>{fmtN(totPaid)}</td>
                    <td colSpan={3}/>
                  </tr>
                )}
              </tbody>
            </table>
          </TW>
        </div>
      ):(
        <div style={{textAlign:"center",padding:"60px 0",background:C.white,borderRadius:8,border:`2px dashed ${C.bdr}`}}>
          <p style={{fontSize:38,marginBottom:12}}>📜</p>
          <p style={{fontSize:14,color:C.txMt,fontWeight:600}}>Search by HP No, Name, or Mobile to view party history</p>
          <p style={{fontSize:12,color:C.txMt,marginTop:6}}>Press F8 to access this page from anywhere</p>
        </div>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════
   HL PAYMENT — Hand Loan Payment entry
═══════════════════════════════════════════════════════════════ */
const HlPayment = ({customers,onUpdate,addLog,user}) => {
  const [q,setQ]=useState("");const[sel,setSel]=useState(null);const[sRes,setSRes]=useState([]);
  const [amount,setAmount]=useState("");const[mode,setMode]=useState("Cash");const[date,setDate]=useState(tod());const[rem,setRem]=useState("");
  const [msg,setMsg]=useState("");

  useEffect(()=>{
    if(!q){setSRes([]);return;}
    const qq=q.toLowerCase();
    setSRes(customers.filter(c=>[c.hpNumber,c.customerName,c.mobile].some(v=>v?.toLowerCase().includes(qq))).slice(0,8));
  },[q,customers]);

  const pick=c=>{setSel(c);setQ("");setSRes([]);};
  const totHL=sel?(sel.payments||[]).reduce((s,p)=>s+Number(p.handLoan||0),0):0;

  const save=()=>{
    if(!sel){setMsg("⚠ Select a customer.");return;}
    if(!amount||Number(amount)<=0){setMsg("⚠ Enter valid amount.");return;}
    const rcpt={id:gid(),rcptNo:`HL-${Date.now().toString(36).toUpperCase()}`,date,amount:Number(amount),
      emiAmount:0,defaultAmt:0,handLoan:Number(amount),addLess:0,
      mode,collector:user.name,remarks:rem,lateDays:0,lateCharge:0,createdAt:new Date().toISOString()};
    const upd={...sel,payments:[...(sel.payments||[]),rcpt],lastRcptDate:date};
    onUpdate(upd);
    addLog({action:"HL_PAYMENT",entity:"Customer",entityId:sel.id,details:`Hand Loan: ${fmt(Number(amount))} — ${sel.customerName}`});
    setMsg("✅ Hand Loan payment saved!");setSel(null);setAmount("");setRem("");setQ("");
    setTimeout(()=>setMsg(""),3000);
  };

  return (
    <div>
      {msg&&<div style={{background:msg.startsWith("✅")?C.gLt:C.rLt,color:msg.startsWith("✅")?"#065F46":"#991B1B",
        padding:"9px 13px",borderRadius:8,marginBottom:12,fontWeight:700,fontSize:13}}>{msg}</div>}
      <div style={{background:C.white,borderRadius:8,border:`1px solid ${C.bdr}`,padding:"13px 15px",marginBottom:12,position:"relative"}}>
        <p style={{fontWeight:700,fontSize:13,marginBottom:9}}>🔍 Search Customer</p>
        <I v={q} on={e=>setQ(e.target.value)} ph="HP No · Customer Name · Mobile..."/>
        {sRes.length>0&&(
          <div style={{position:"absolute",top:"100%",left:0,right:0,background:C.white,
            border:`1px solid ${C.bdr}`,borderRadius:"0 0 8px 8px",zIndex:200,boxShadow:"0 8px 24px rgba(0,0,0,.15)",margin:"0 15px"}}>
            {sRes.map(c=>(
              <div key={c.id} onClick={()=>pick(c)}
                style={{padding:"9px 13px",cursor:"pointer",borderBottom:"1px solid #EEF2F7"}}
                onMouseEnter={e=>e.currentTarget.style.background=C.hov}
                onMouseLeave={e=>e.currentTarget.style.background=C.white}>
                <p style={{margin:0,fontWeight:700,fontSize:12}}>{c.customerName}
                  <span style={{color:C.amber,fontFamily:"'IBM Plex Mono',monospace",marginLeft:8}}>#{c.hpNumber}</span></p>
                <p style={{margin:0,fontSize:10,color:C.txMt}}>{c.mobile} · {c.regNumber}</p>
              </div>
            ))}
          </div>
        )}
      </div>
      {sel&&(
        <div style={{display:"grid",gridTemplateColumns:"1fr 280px",gap:13}}>
          <div style={{background:"#EFF9FF",border:`2px solid #0891B2`,borderRadius:8,padding:"14px 18px"}}>
            <div style={{background:"#0891B2",borderRadius:5,padding:"6px 14px",marginBottom:12,display:"flex",justifyContent:"space-between"}}>
              <span style={{color:"#fff",fontWeight:700,fontSize:13,fontFamily:"'IBM Plex Mono',monospace"}}>HL PAYMENT ENTRY</span>
              <span style={{color:"rgba(255,255,255,.6)",fontSize:11}}>{sel.customerName} · {sel.hpNumber}</span>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"9px 15px",marginBottom:12}}>
              <Fd label="Payment Date"><I v={date} on={e=>setDate(e.target.value)} type="date"/></Fd>
              <Fd label="Pay Mode"><Sl v={mode} on={e=>setMode(e.target.value)} opts={PAY_MODES}/></Fd>
              <Fd label="Hand Loan Amount (₹)" span="2">
                <I v={amount} on={e=>setAmount(e.target.value)} type="number" ph="0"
                  sx={{fontFamily:"'IBM Plex Mono',monospace",fontSize:16,fontWeight:700,borderColor:C.blue,color:C.blue}}/>
              </Fd>
              <Fd label="Remarks" span="2"><I v={rem} on={e=>setRem(e.target.value)} ph="Optional remarks"/></Fd>
            </div>
            <div style={{display:"flex",justifyContent:"flex-end",gap:8}}>
              <Bt c="✕ Clear" on={()=>setSel(null)} v="outline" sm/>
              <Bt c="💾 Save HL Payment" on={save} v="success" sx={{padding:"6px 20px"}}/>
            </div>
          </div>
          <div style={{background:C.white,border:`1px solid ${C.bdr}`,borderRadius:8,padding:"13px 15px"}}>
            <p style={{fontWeight:700,fontSize:12,margin:"0 0 9px"}}>📊 HL Summary</p>
            {[["Customer",sel.customerName],["HP Number",sel.hpNumber],["Mobile",sel.mobile],
              ["Loan Amount",fmt(sel.loanAmount)],["Total HL Paid",fmt(totHL)]].map(([l,v])=>(
              <div key={l} style={{display:"flex",justifyContent:"space-between",padding:"5px 0",borderBottom:"1px solid #EEF2F7",fontSize:12}}>
                <span style={{color:C.txMt}}>{l}</span><span style={{fontWeight:700}}>{v}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {!sel&&!msg&&<div style={{textAlign:"center",padding:"60px 0",background:C.white,borderRadius:8,border:`2px dashed ${C.bdr}`}}>
        <p style={{fontSize:38,marginBottom:12}}>🤝</p>
        <p style={{fontSize:14,color:C.txMt,fontWeight:600}}>Search customer to record Hand Loan payment</p>
      </div>}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════
   ROOT APP
═══════════════════════════════════════════════════════════════ */
export default function App() {
  const [user,setUser]=useState(null);
  const [page,setPage]=useState("dashboard");
  const [custs,setCusts]=useState([]);
  const [expenses,setExp]=useState([]);
  const [users,setUsers]=useState(SEED_USERS);
  const [settings,setSett]=useState(DEF_SETTINGS);
  const [logs,setLogs]=useState([]);
  const [mArea,setMA]=useState([]),[mModel,setMM]=useState([]),[mAgent,setMAg]=useState([]);
  const [loaded,setLoaded]=useState(false);
  const [showCalc,setShowCalc]=useState(false);
  const [custModal,setCustModal]=useState(null);
  const [duesModal,setDuesModal]=useState(null);
  const [rcptInit,setRcptInit]=useState(null);

  useEffect(()=>{
    Promise.all([DB.get("pff_c"),DB.get("pff_e"),DB.get("pff_u"),DB.get("pff_s"),DB.get("pff_l"),DB.get("pff_ma"),DB.get("pff_mm"),DB.get("pff_mag")])
      .then(([c,e,u,s,l,ma,mm,mag])=>{
        if(c)setCusts(c);if(e)setExp(e);if(u)setUsers(u);if(s)setSett(s);
        if(l)setLogs(l);if(ma)setMA(ma);if(mm)setMM(mm);if(mag)setMAg(mag);
        setLoaded(true);
      });
  },[]);
  useEffect(()=>{if(loaded)DB.set("pff_c",custs);},[custs,loaded]);
  useEffect(()=>{if(loaded)DB.set("pff_e",expenses);},[expenses,loaded]);
  useEffect(()=>{if(loaded)DB.set("pff_u",users);},[users,loaded]);
  useEffect(()=>{if(loaded)DB.set("pff_s",settings);},[settings,loaded]);
  useEffect(()=>{if(loaded)DB.set("pff_l",logs);},[logs,loaded]);
  useEffect(()=>{if(loaded)DB.set("pff_ma",mArea);},[mArea,loaded]);
  useEffect(()=>{if(loaded)DB.set("pff_mm",mModel);},[mModel,loaded]);
  useEffect(()=>{if(loaded)DB.set("pff_mag",mAgent);},[mAgent,loaded]);

  /* Keyboard shortcuts */
  useEffect(()=>{
    const h=e=>{
      if(e.ctrlKey&&e.key==="F12"){e.preventDefault();setShowCalc(c=>!c);return;}
      if(e.ctrlKey)return;
      const map={F2:"rpt_search",F7:"hp_ledger",F8:"hp_party_history",F10:"acc_cash"};
      if(map[e.key]){e.preventDefault();setPage(map[e.key]);}
    };
    window.addEventListener("keydown",h);return()=>window.removeEventListener("keydown",h);
  },[]);

  const addLog=useCallback(entry=>{
    setLogs(prev=>[...prev.slice(-999),{...entry,id:gid(),ts:new Date().toISOString(),user:user?.name||"System"}]);
  },[user]);

  const saveCust=useCallback(c=>{
    setCusts(prev=>{const i=prev.findIndex(x=>x.id===c.id);if(i>=0){const n=[...prev];n[i]=c;return n;}return[...prev,c];});
    addLog({action:c.id?"EDIT":"ADD",entity:"Customer",entityId:c.id||"new",details:`${c.customerName} (${c.hpNumber})`});
    setCustModal(null);
  },[addLog]);
  const delCust=useCallback(id=>{const c=custs.find(x=>x.id===id);setCusts(prev=>prev.filter(x=>x.id!==id));addLog({action:"DELETE",entity:"Customer",entityId:id,details:`${c?.customerName} (${c?.hpNumber})`});},[custs,addLog]);
  const updCust=useCallback(c=>setCusts(prev=>prev.map(x=>x.id===c.id?c:x)),[]);
  const nextHp=useMemo(()=>{const nums=custs.map(c=>parseInt((c.hpNumber||"").replace(/\D/g,""))||0);return(settings?.company?.hpPrefix||"A")+String((nums.length?Math.max(...nums):0)+1).padStart(3,"0");},[custs,settings]);

  const openRcpt=useCallback(c=>{setRcptInit(c);setPage("hp_receipt");},[]);
  const openEdit=useCallback(c=>{setCustModal(c);setPage("hp_ledger");},[]);

  const getPage=()=>{
    if(page==="dashboard") return <Dashboard customers={custs} expenses={expenses} setPage={setPage}/>;
    if(page==="hp_ledger") return <HpLedger customers={custs} settings={settings} onAdd={hp=>setCustModal({...emptyC(),hpNumber:hp})} onEdit={setCustModal} onDel={delCust} onReceipt={openRcpt} onDues={c=>setDuesModal(c)}/>;
    if(page==="hl_payment") return <HlPayment customers={custs} onUpdate={updCust} addLog={addLog} user={user}/>;
    if(page==="hp_receipt") return <HpReceipt customers={custs} onUpdate={updCust} settings={settings} addLog={addLog} user={user} initCust={rcptInit}/>;    if(page==="settlement") return <Settlement customers={custs} onUpdate={updCust} addLog={addLog}/>;
    if(page==="reloan") return <Placeholder icon="🔁" title="Re-Loan Module" desc="Re-finance existing customers with previous history & carry-forward balance."/>;
    if(page==="documents") return <div style={{background:C.white,borderRadius:8,border:`1px solid ${C.bdr}`,padding:"16px 18px"}}><SB t="Document Management" icon="📂"/><p style={{fontSize:13,color:C.txMt,marginBottom:14}}>Upload and manage customer documents.</p><div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:11}}>{"Aadhaar,PAN Card,RC Book,Insurance,Guarantor Proof,Customer Photo,Vehicle Photo,Address Proof".split(",").map(d=><div key={d} style={{border:`2px dashed ${C.bdr}`,borderRadius:8,padding:"18px 10px",textAlign:"center",cursor:"pointer"}}><p style={{fontSize:24,margin:"0 0 5px"}}>📄</p><p style={{fontSize:11,fontWeight:600}}>{d}</p><p style={{fontSize:10,color:C.txMt}}>Upload</p></div>)}</div></div>;
    if(page==="voucher") return <VoucherEntry addLog={addLog}/>;
    if(page==="hp_party_history") return <HpPartyHistory customers={custs}/>;
    if(page==="postdt") return <Placeholder icon="🗓" title="Post-Dated Cheque" desc="Track post-dated cheques from customers."/>;
    if(page==="cheque_ret") return <Placeholder icon="↩️" title="Cheque Return" desc="Manage returned/bounced cheques."/>;
    if(page==="mst_model") return <MstrPage title="Vehicle Model" items={mModel} onSave={setMM}/>;
    if(page==="mst_area") return <MstrPage title="Area" items={mArea} onSave={setMA}/>;
    if(page==="mst_broker") return <MstrPage title="Broker" items={[]} onSave={()=>{}}/>;
    if(page==="mst_agent") return <MstrPage title="Agent" items={mAgent} onSave={setMAg}/>;
    if(page==="mst_rto") return <MstrPage title="RTO" items={[]} onSave={()=>{}}/>;
    if(page==="mst_insurer") return <MstrPage title="Insurance Company" items={[]} onSave={()=>{}}/>;
    if(page==="mst_dealer") return <MstrPage title="Dealer" items={[]} onSave={()=>{}}/>;
    if(page==="rpt_due") return <DueRpt customers={custs}/>;
    if(page==="rpt_party") return <CollRpt customers={custs}/>;
    if(page==="rpt_cust_hist") return <CollRpt customers={custs}/>;
    if(page==="rpt_demand") return <DueRpt customers={custs}/>;
    if(page==="rpt_collection") return <CollRpt customers={custs}/>;
    if(page==="rpt_outstanding") return <DueRpt customers={custs}/>;
    if(page==="rpt_pnl") return <PnLRpt customers={custs} expenses={expenses}/>;
    if(page==="rpt_search") return <SearchRpt customers={custs} onReceipt={openRcpt} onEdit={openEdit} setPage={pg=>{setPage(pg);if(pg!=="hp_receipt")setRcptInit(null);}}/>;
    if(page==="hp_party_history") return <HpPartyHistory customers={custs}/>;
    if(page==="acc_cash") return <CashBook customers={custs} expenses={expenses}/>;
    if(page==="acc_day") return <CollRpt customers={custs}/>;
    if(page==="acc_ledger") return <SearchRpt customers={custs} onReceipt={openRcpt} onEdit={openEdit} setPage={pg=>{setPage(pg);if(pg!=="hp_receipt")setRcptInit(null);}}/>; 
    if(page==="acc_expense") return <ExpenseEntry expenses={expenses} onAdd={e=>setExp(p=>[...p,e])} onDel={id=>setExp(p=>p.filter(x=>x.id!==id))}/>;
    if(page==="ft_setup"||page==="ft_voucher_setup") return <GenSetup settings={settings} onSave={s=>{setSett(s);addLog({action:"EDIT",entity:"Settings",entityId:"s",details:"Settings updated"});}}/>;
    if(page==="ft_sms"||page==="ft_autosms") return <SmsPage settings={settings} onSave={s=>setSett(p=>({...p,...s}))}/>;
    if(page==="ft_users") return <UserMgmt users={users} onSave={setUsers}/>;
    if(page==="ft_history") return <Audit logs={logs}/>;
    if(page==="ft_tally") return <TallyPage/>;
    if(page==="ft_calc") return <div style={{textAlign:"center",padding:"40px 0",color:C.txMt}}><p style={{fontSize:38}}>🖩</p><p style={{fontWeight:700,fontSize:14}}>Built-in Calculator</p><p style={{fontSize:12,marginTop:8}}>Press <strong>Ctrl+F12</strong> anywhere to open the floating calculator.<br/>Or click the 🖩 button in the sidebar footer.</p></div>;
    if(page==="ft_backup") return <BackupPage customers={custs} expenses={expenses} users={users} settings={settings}
      onRestore={d=>{if(d.customers)setCusts(p=>{const m=[...p];d.customers.forEach(c=>{if(!m.find(x=>x.id===c.id))m.push(c);});return m;});if(d.expenses)setExp(d.expenses);if(d.settings)setSett(d.settings);}}/>;
    return <Dashboard customers={custs} expenses={expenses} setPage={setPage}/>;
  };

  if(!loaded) return <div style={{display:"flex",alignItems:"center",justifyContent:"center",minHeight:"100vh",fontFamily:"'IBM Plex Sans',sans-serif",color:C.txMt,flexDirection:"column",gap:12}}><span style={{fontSize:32}}>🏦</span><span style={{fontSize:14,fontWeight:700}}>Loading {APP}…</span></div>;
  if(!user) return <Login onLogin={setUser} co={settings?.company}/>;

  return (
    <>
      <style>{GCS}</style>
      <div style={{display:"flex",height:"100vh",overflow:"hidden",background:C.bg,fontFamily:"'IBM Plex Sans',sans-serif"}}>
        <Sidebar page={page} setPage={p=>{setPage(p);if(p!=="hp_receipt")setRcptInit(null);}} user={user} onLogout={()=>setUser(null)} onCalc={()=>setShowCalc(c=>!c)}/>
        <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
          <Topbar page={page} co={settings?.company} user={user}/>
          <div style={{flex:1,overflowY:"auto",padding:14}}>{getPage()}</div>
        </div>
    </div>
      {custModal&&<CustForm cust={custModal?.id?custModal:null} nextHp={custModal?.hpNumber||nextHp} onSave={saveCust} onClose={()=>setCustModal(null)}/>}
      {duesModal&&<DueSched cust={duesModal} onClose={()=>setDuesModal(null)}/>}
      {showCalc&&<Calc onClose={()=>setShowCalc(false)}/>}
    </>
  );
}