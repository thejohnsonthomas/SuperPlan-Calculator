import React, { useState, useCallback, useMemo } from "react";

const _l = document.createElement("link");
_l.rel = "stylesheet";
_l.href = "https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap";
document.head.appendChild(_l);

const C = {
  bg:"#09000F", s0:"#0D0118", s1:"#120120", s2:"#180228", s3:"#1E0430",
  border:"#220636", borderA:"#FF005522",
  pink:"#FF0055", pinkLt:"#FF3377", pinkDk:"#CC0044", pinkBg:"#FF00550D",
  sage:"#65CB9A", sageBg:"#65CB9A0F",
  sun:"#F9D24B", sunBg:"#F9D24B0F",
  aqua:"#7794EF", violet:"#6F60BF",
  white:"#FFFFFF", w80:"#F7F7F7", w60:"#C0C5CA", w40:"#9A9FA6", w20:"#5D6369", w10:"#2D1040",
};
const F = {fontFamily:"'Inter',-apple-system,sans-serif"};

const PRICING = {
  monthly: { super:179, pro:149 },
  annual:  { super:159, pro:129 },
};
const ADDON_ENDPOINT = 75;
const ADDON_NETWORK  = 20;

const PLANS = [
  { v:"super", label:"Super",  sub:"PSA + RMM + MDM" },
  { v:"pro",   label:"Pro",    sub:"PSA + RMM" },
];

function usd(n){ return n.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2}); }
function daysBetween(a,b){ return Math.round((b-a)/(1000*60*60*24)); }

function nextAnniversary(billingStart, fromDate) {
  const s = new Date(billingStart+"T00:00:00");
  const f = new Date(fromDate+"T00:00:00");
  let next = new Date(s);
  while (next <= f) {
    next = new Date(next);
    next.setMonth(next.getMonth()+1);
  }
  return next;
}

function cycleInfo(tenure, billingStart, changeDate) {
  const bs = new Date(billingStart+"T00:00:00");
  const cd = new Date(changeDate+"T00:00:00");
  if (bs > cd) return null;

  let cycleStart, cycleEnd;
  if (tenure === "monthly") {
    cycleStart = new Date(bs);
    while (true) {
      const next = new Date(cycleStart);
      next.setMonth(next.getMonth()+1);
      if (next > cd) { cycleEnd = next; break; }
      cycleStart = next;
    }
  } else {
    cycleStart = new Date(bs);
    while (true) {
      const next = new Date(cycleStart);
      next.setFullYear(next.getFullYear()+1);
      if (next > cd) { cycleEnd = next; break; }
      cycleStart = next;
    }
  }

  const totalDays = daysBetween(cycleStart, cycleEnd);
  const remDays   = daysBetween(cd, cycleEnd);
  return { cycleStart, cycleEnd, totalDays, remDays, pct: (remDays/totalDays)*100 };
}

// ── Atoms ──────────────────────────────────────────────────────────────────

function Step({n, label}) {
  return (
    <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}>
      <div style={{width:22,height:22,borderRadius:"50%",flexShrink:0,
        background:C.pinkBg,border:`1px solid ${C.pink}44`,
        display:"flex",alignItems:"center",justifyContent:"center",
        fontSize:9,fontWeight:900,color:C.pink}}>
        {n}
      </div>
      <span style={{...F,fontSize:10,fontWeight:800,color:C.w20,textTransform:"uppercase",letterSpacing:"0.12em"}}>{label}</span>
      <div style={{flex:1,height:1,background:`linear-gradient(90deg,${C.border},transparent)`}}/>
    </div>
  );
}

function FocusInput({iconEl,style={},pill,...props}) {
  const [fo,setFo]=useState(false);
  return (
    <div style={{position:"relative"}}>
      {iconEl&&<div style={{position:"absolute",left:13,top:"50%",transform:"translateY(-50%)",
        pointerEvents:"none",color:fo?C.pink:C.w20,transition:"color 0.15s",lineHeight:0}}>{iconEl}</div>}
      <input {...props}
        onFocus={e=>{setFo(true);props.onFocus&&props.onFocus(e);}}
        onBlur={e=>{setFo(false);props.onBlur&&props.onBlur(e);}}
        style={{...F,width:"100%",boxSizing:"border-box",
          padding:iconEl?"11px 14px 11px 40px":"11px 14px",
          fontSize:14,fontWeight:500,color:C.white,
          background:C.s3,border:`1px solid ${fo?C.pink:C.border}`,
          borderRadius:10,outline:"none",colorScheme:"dark",
          boxShadow:fo?`0 0 0 3px ${C.pink}14`:"none",
          transition:"all 0.15s",...style}}
      />
      {pill&&<span style={{position:"absolute",right:12,top:"50%",transform:"translateY(-50%)",
        fontSize:11,fontWeight:700,color:C.w20,background:C.s2,
        border:`1px solid ${C.border}`,borderRadius:6,padding:"2px 8px",pointerEvents:"none"}}>{pill}</span>}
    </div>
  );
}

function Stepper({label, value, onChange, min=0}) {
  return (
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",
      background:C.s3,border:`1px solid ${C.border}`,borderRadius:10,padding:"6px 8px 6px 14px"}}>
      <span style={{...F,fontSize:13,fontWeight:500,color:C.w60}}>{label}</span>
      <div style={{display:"flex",alignItems:"center",gap:10}}>
        <button onClick={()=>onChange(Math.max(min,value-1))} style={{
          ...F,width:28,height:28,borderRadius:7,border:`1px solid ${C.border}`,
          background:C.s2,color:C.w40,fontSize:16,cursor:"pointer",
          display:"flex",alignItems:"center",justifyContent:"center",lineHeight:1}}>−</button>
        <span style={{...F,fontSize:16,fontWeight:800,color:C.white,minWidth:28,textAlign:"center"}}>{value}</span>
        <button onClick={()=>onChange(value+1)} style={{
          ...F,width:28,height:28,borderRadius:7,border:`1px solid ${C.pink}44`,
          background:C.pinkBg,color:C.pink,fontSize:16,cursor:"pointer",
          display:"flex",alignItems:"center",justifyContent:"center",lineHeight:1}}>+</button>
      </div>
    </div>
  );
}

function PlanCards({value, onChange}) {
  return (
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
      {PLANS.map(p=>{
        const on=value===p.v;
        return (
          <button key={p.v} onClick={()=>onChange(p.v)} style={{
            ...F,cursor:"pointer",textAlign:"left",padding:"16px 14px",
            borderRadius:13,transition:"all 0.18s",
            background:on?`linear-gradient(160deg,${C.pinkBg},${C.s3})`:"transparent",
            border:`1px solid ${on?C.pink:C.border}`,
            boxShadow:on?`0 0 0 1px ${C.pink}20,0 6px 24px ${C.pink}18`:"none"}}>
            <div style={{marginBottom:10}}>
              {on
                ?<div style={{width:16,height:16,borderRadius:"50%",background:C.pink,
                    display:"flex",alignItems:"center",justifyContent:"center",
                    boxShadow:`0 0 12px ${C.pink}80`}}>
                    <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                      <path d="M1.5 4l2 2L6.5 2" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                :<div style={{width:16,height:16,borderRadius:"50%",border:`1.5px solid ${C.w10}`}}/>
              }
            </div>
            <p style={{...F,margin:"0 0 3px",fontSize:14,fontWeight:800,
              color:on?C.white:C.w20,letterSpacing:"-0.01em"}}>{p.label}</p>
            <p style={{...F,margin:0,fontSize:10,fontWeight:400,
              color:on?C.pinkLt+"70":C.w10}}>{p.sub}</p>
          </button>
        );
      })}
    </div>
  );
}

function TenureToggle({value, onChange}) {
  return (
    <div style={{display:"flex",background:C.s3,
      border:`1px solid ${C.border}`,borderRadius:11,padding:3,gap:3,marginTop:10}}>
      {[{v:"monthly",label:"Monthly"},{v:"annual",label:"Annual"}].map(o=>{
        const on=value===o.v;
        return (
          <button key={o.v} onClick={()=>onChange(o.v)} style={{
            ...F,flex:1,padding:"9px 0",fontSize:12,fontWeight:700,border:"none",
            borderRadius:8,cursor:"pointer",transition:"all 0.18s",
            background:on?`linear-gradient(90deg,${C.pinkDk},${C.pink})`:"transparent",
            color:on?C.white:C.w20,
            boxShadow:on?`0 2px 14px ${C.pink}55`:"none"}}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

function InfoBox({children, color}) {
  return (
    <div style={{display:"flex",alignItems:"flex-start",gap:10,
      background:color+"0F",border:`1px solid ${color}30`,
      borderRadius:12,padding:"11px 14px",marginBottom:10,fontSize:12,...F,color}}>
      {children}
    </div>
  );
}

function CycleBar({ci, changeDate}) {
  if (!ci) return null;
  const fmt=d=>d.toLocaleDateString("en-US",{month:"short",day:"numeric"});
  return (
    <div style={{marginTop:12}}>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
        <span style={{...F,fontSize:11,color:C.w20}}>Remaining in current cycle</span>
        <span style={{...F,fontSize:11,fontWeight:700,color:C.aqua}}>
          {ci.remDays} of {ci.totalDays} days
        </span>
      </div>
      <div style={{position:"relative",height:6,background:C.s3,borderRadius:99,overflow:"hidden"}}>
        <div style={{position:"absolute",left:0,top:0,height:"100%",width:`${100-ci.pct}%`,
          borderRadius:99,background:`linear-gradient(90deg,${C.pinkDk},${C.pink})`,opacity:0.35}}/>
        <div style={{position:"absolute",right:0,top:0,height:"100%",width:`${ci.pct}%`,
          borderRadius:99,background:`linear-gradient(90deg,${C.aqua},${C.violet})`}}/>
      </div>
      <div style={{display:"flex",justifyContent:"space-between",marginTop:5}}>
        <span style={{...F,fontSize:10,color:C.w10}}>
          ← {fmt(ci.cycleStart)} (billed)
        </span>
        <span style={{...F,fontSize:10,color:C.aqua,fontWeight:600}}>
          {fmt(ci.cycleEnd)} (next bill) →
        </span>
      </div>
    </div>
  );
}

function ResultRow({label, value, color=C.white, sub, large=false}) {
  return (
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",
      padding:"11px 0",borderBottom:`1px solid ${C.border}55`}}>
      <div>
        <p style={{...F,margin:0,fontSize:12,color:C.w40}}>{label}</p>
        {sub&&<p style={{...F,margin:"2px 0 0",fontSize:10,color:C.w20}}>{sub}</p>}
      </div>
      <span style={{...F,fontSize:large?22:14,fontWeight:large?900:700,color}}>${usd(value)}</span>
    </div>
  );
}

// ── App ────────────────────────────────────────────────────────────────────
export default function App() {
  const today=new Date();
  const pad=n=>String(n).padStart(2,"0");
  const defDate=`${today.getFullYear()}-${pad(today.getMonth()+1)}-${pad(today.getDate())}`;

  const [f,setF]=useState({
    plan:"super", tenure:"monthly",
    billingStart: (() => {
      const d=new Date(today); d.setDate(d.getDate()-10);
      return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
    })(),
    changeDate: defDate,
    currentTechs:1, addTechs:1,
    addEndpointPacks:0, addNetworkPacks:0,
  });

  const [result, setResult] = useState(null);
  const [dirty, setDirty] = useState(true);
  const [err, setErr] = useState("");

  const set=(k,v)=>{setF(p=>({...p,[k]:v}));setDirty(true);};

  const ci = useMemo(()=>{
    if (!f.billingStart||!f.changeDate) return null;
    try { return cycleInfo(f.tenure, f.billingStart, f.changeDate); } catch{ return null; }
  },[f.tenure,f.billingStart,f.changeDate]);

  const totalCurrentTechs = f.currentTechs + f.addTechs;
  const includedEndpoints = totalCurrentTechs * 150;
  const ratePerTech = PRICING[f.tenure][f.plan];

  const calculate = useCallback(()=>{
    if (!f.billingStart){setErr("Enter the billing start date.");return;}
    if (!f.changeDate){setErr("Enter the change date.");return;}
    if (f.addTechs<1 && f.addEndpointPacks<1 && f.addNetworkPacks<1){
      setErr("Add at least 1 tech, endpoint pack, or network monitoring pack.");return;
    }
    const info = cycleInfo(f.tenure, f.billingStart, f.changeDate);
    if (!info){setErr("Change date must be after the billing start date.");return;}
    if (info.remDays<=0){setErr("No days remaining in the current cycle.");return;}
    setErr("");

    const pct = info.remDays / info.totalDays;
    const techRate = PRICING[f.tenure][f.plan];

    const proratedTechs    = f.addTechs * techRate * pct;
    const proratedEndpoint = f.addEndpointPacks * ADDON_ENDPOINT;
    const proratedNetwork  = f.addNetworkPacks * ADDON_NETWORK;
    const totalProrated    = proratedTechs + proratedEndpoint + proratedNetwork;

    const fullTechs        = totalCurrentTechs * techRate;
    const totalEP          = f.addEndpointPacks * ADDON_ENDPOINT;
    const totalNM          = f.addNetworkPacks * ADDON_NETWORK;
    const nextBillTotal    = fullTechs + totalEP + totalNM;

    const nextBillDate = info.cycleEnd.toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric"});

    setResult({
      proratedTechs, proratedEndpoint, proratedNetwork, totalProrated,
      fullTechs, totalEP, totalNM, nextBillTotal,
      nextBillDate, info, pct,
      techRate, totalCurrentTechs,
      includedEndpoints: totalCurrentTechs*150,
    });
    setDirty(false);
  },[f, totalCurrentTechs]);

  return (
    <div style={{...F,background:C.bg,minHeight:"100vh"}}>

      {/* Nav */}
      <nav style={{background:`${C.s0}f2`,backdropFilter:"blur(20px)",
        borderBottom:`1px solid ${C.border}`,height:58,
        display:"flex",alignItems:"center",justifyContent:"space-between",
        padding:"0 28px",position:"sticky",top:0,zIndex:100}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <div style={{width:32,height:32,borderRadius:8,flexShrink:0,
            background:`linear-gradient(135deg,${C.pinkDk},${C.pink})`,
            display:"flex",alignItems:"center",justifyContent:"center",
            boxShadow:`0 2px 14px ${C.pink}60`,fontSize:14,fontWeight:900,color:C.white}}>S</div>
          <span style={{fontSize:14,fontWeight:800,color:C.white,letterSpacing:"-0.02em"}}>SuperOps</span>
          <span style={{color:C.border,fontSize:18,margin:"0 2px",fontWeight:200}}>|</span>
          <span style={{fontSize:12,color:C.w20,fontWeight:500}}>Super & Pro — Tech Proration</span>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:6,
          background:C.pinkBg,border:`1px solid ${C.pink}35`,
          borderRadius:999,padding:"4px 12px"}}>
          <div style={{width:5,height:5,borderRadius:"50%",background:C.pink,boxShadow:`0 0 7px ${C.pink}`}}/>
          <span style={{...F,fontSize:9,fontWeight:800,color:C.pink,letterSpacing:"0.1em",textTransform:"uppercase"}}>Internal Tool</span>
        </div>
      </nav>

      <div style={{maxWidth:660,margin:"0 auto",padding:"36px 20px 80px"}}>

        {/* Hero */}
        <div style={{marginBottom:30}}>
          <p style={{...F,margin:"0 0 8px",fontSize:10,fontWeight:700,color:C.pinkDk,letterSpacing:"0.16em",textTransform:"uppercase"}}>
            Subscription Billing · Mid-Cycle
          </p>
          <h1 style={{...F,margin:"0 0 10px",fontSize:30,fontWeight:900,color:C.white,letterSpacing:"-0.03em",lineHeight:1.1}}>
            Tech Seat Proration
          </h1>
          <p style={{...F,margin:0,fontSize:13,color:C.w20,lineHeight:1.7,maxWidth:460}}>
            Adding a technician mid-subscription? Calculate exactly what to charge for the remainder of their current billing cycle.
          </p>
        </div>

        {/* ── Form ── */}
        <div style={{background:C.s1,border:`1px solid ${C.border}`,
          borderRadius:18,padding:26,boxShadow:"0 12px 48px rgba(0,0,0,0.6)",marginBottom:14}}>

          {/* 01 Plan */}
          <Step n="01" label="Plan & Tenure"/>
          <div style={{marginBottom:26}}>
            <PlanCards value={f.plan} onChange={v=>set("plan",v)}/>
            <TenureToggle value={f.tenure} onChange={v=>set("tenure",v)}/>
            <div style={{display:"flex",alignItems:"center",gap:8,marginTop:12,
              background:C.pinkBg,border:`1px solid ${C.pink}25`,borderRadius:10,padding:"9px 14px"}}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <circle cx="7" cy="7" r="6" stroke={C.pink} strokeWidth="1.3"/>
                <path d="M7 4.5v3M7 9.5h.01" stroke={C.pink} strokeWidth="1.4" strokeLinecap="round"/>
              </svg>
              <span style={{...F,fontSize:11,color:C.w40}}>
                <strong style={{color:C.pink}}>${ratePerTech}/tech</strong> · 150 included endpoints per seat · Billing follows subscription date
              </span>
            </div>
          </div>

          {/* 02 Billing dates */}
          <Step n="02" label="Billing Cycle Dates"/>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:26}}>
            <div>
              <label style={{...F,display:"block",fontSize:11,fontWeight:700,color:C.w20,
                letterSpacing:"0.08em",textTransform:"uppercase",marginBottom:7}}>
                Billing Start Date
              </label>
              <FocusInput type="date" value={f.billingStart}
                onChange={e=>set("billingStart",e.target.value)}
                style={{colorScheme:"dark"}}
                iconEl={<svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <rect x="1" y="2.5" width="12" height="11" rx="2" stroke="currentColor" strokeWidth="1.3"/>
                  <path d="M1 6h12M4.5 1v3M9.5 1v3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                </svg>}
              />
              <p style={{...F,margin:"5px 0 0",fontSize:10,color:C.w10}}>When their subscription started</p>
            </div>
            <div>
              <label style={{...F,display:"block",fontSize:11,fontWeight:700,color:C.w20,
                letterSpacing:"0.08em",textTransform:"uppercase",marginBottom:7}}>
                Date of Change
              </label>
              <FocusInput type="date" value={f.changeDate}
                onChange={e=>set("changeDate",e.target.value)}
                style={{colorScheme:"dark"}}
                iconEl={<svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <rect x="1" y="2.5" width="12" height="11" rx="2" stroke="currentColor" strokeWidth="1.3"/>
                  <path d="M1 6h12M4.5 1v3M9.5 1v3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                </svg>}
              />
              <p style={{...F,margin:"5px 0 0",fontSize:10,color:C.w10}}>When you're adding the new seat</p>
            </div>
          </div>
          {ci && <CycleBar ci={ci} changeDate={f.changeDate}/>}
          <div style={{marginBottom:26}}/>

          {/* 03 Techs */}
          <Step n="03" label="Technician Seats"/>
          <div style={{display:"flex",flexDirection:"column",gap:8,marginBottom:12}}>
            <Stepper label="Current tech seats" value={f.currentTechs}
              min={1} onChange={v=>set("currentTechs",v)}/>
            <Stepper label="Tech seats to add" value={f.addTechs}
              min={0} onChange={v=>set("addTechs",v)}/>
          </div>
          <div style={{display:"flex",gap:8,marginBottom:26,flexWrap:"wrap"}}>
            <span style={{...F,fontSize:11,color:C.w20,background:C.s3,
              border:`1px solid ${C.border}`,borderRadius:999,padding:"4px 12px"}}>
              {f.currentTechs} current + {f.addTechs} new = <strong style={{color:C.white}}>{totalCurrentTechs} total techs</strong>
            </span>
            <span style={{...F,fontSize:11,color:C.aqua,background:C.aqua+"12",
              border:`1px solid ${C.aqua}30`,borderRadius:999,padding:"4px 12px"}}>
              {includedEndpoints.toLocaleString()} endpoints included
            </span>
          </div>

          {/* 04 Add-ons */}
          <Step n="04" label="Add-ons — Optional"/>
          <div style={{display:"flex",flexDirection:"column",gap:8,marginBottom:20}}>
            <Stepper label={`Endpoint Pack (+150 endpoints · $${ADDON_ENDPOINT}/pack)`}
              value={f.addEndpointPacks} min={0} onChange={v=>set("addEndpointPacks",v)}/>
            <Stepper label={`Network Monitoring Pack · $${ADDON_NETWORK}/pack`}
              value={f.addNetworkPacks} min={0} onChange={v=>set("addNetworkPacks",v)}/>
          </div>

          {err&&(
            <div style={{display:"flex",gap:8,alignItems:"center",marginBottom:14,
              background:"#FF00550C",border:`1px solid ${C.pink}35`,
              borderRadius:10,padding:"10px 14px",fontSize:12,...F,color:"#FF6680"}}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <circle cx="7" cy="7" r="6" stroke="#FF6680" strokeWidth="1.3"/>
                <path d="M7 4v3M7 9.5h.01" stroke="#FF6680" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
              {err}
            </div>
          )}

          <button onClick={calculate} style={{
            ...F,width:"100%",padding:"13px 0",borderRadius:12,
            border:dirty?"none":`1px solid ${C.border}`,
            cursor:"pointer",fontSize:14,fontWeight:700,letterSpacing:"0.02em",transition:"all 0.2s",
            background:dirty?`linear-gradient(90deg,${C.pinkDk},${C.pink},${C.pinkLt})`:C.s3,
            color:dirty?C.white:C.w20,
            boxShadow:dirty?`0 4px 28px ${C.pink}60`:"none",
          }}>
            {dirty?"⚡  Calculate Proration":"✓  Up to date"}
          </button>
        </div>

        {/* Empty state */}
        {!result&&(
          <div style={{border:`1px dashed ${C.border}`,borderRadius:18,
            padding:"40px 24px",textAlign:"center"}}>
            <div style={{width:48,height:48,borderRadius:14,margin:"0 auto 14px",
              background:C.pinkBg,border:`1px solid ${C.pink}25`,
              display:"flex",alignItems:"center",justifyContent:"center",fontSize:22}}>⚡</div>
            <p style={{...F,margin:"0 0 4px",fontSize:14,fontWeight:700,color:C.w40}}>No calculation yet</p>
            <p style={{...F,margin:0,fontSize:12,color:C.w20}}>Fill in the steps above and hit Calculate</p>
          </div>
        )}

        {/* Results */}
        {result&&(
          <>
            {/* Hero result */}
            <div style={{position:"relative",overflow:"hidden",
              background:`linear-gradient(145deg,${C.s1} 0%,#1E0535 50%,${C.s1} 100%)`,
              border:`1px solid ${C.borderA}`,borderRadius:18,padding:28,marginBottom:12,
              boxShadow:`0 16px 56px ${C.pink}25`}}>
              <div style={{position:"absolute",inset:0,pointerEvents:"none",opacity:0.45,
                backgroundImage:`radial-gradient(circle,${C.pink}18 1px,transparent 1px)`,
                backgroundSize:"22px 22px"}}/>
              <div style={{position:"absolute",top:-80,right:-80,width:240,height:240,
                borderRadius:"50%",background:C.pink,opacity:0.05,filter:"blur(48px)",pointerEvents:"none"}}/>

              <div style={{position:"relative"}}>
                <div style={{display:"flex",justifyContent:"space-between",
                  alignItems:"flex-start",marginBottom:24,flexWrap:"wrap",gap:14}}>
                  <div>
                    <p style={{...F,margin:"0 0 10px",fontSize:9,fontWeight:800,
                      color:C.pink+"88",letterSpacing:"0.16em",textTransform:"uppercase"}}>
                      Prorated Amount · Due Today
                    </p>
                    <p style={{...F,margin:0,fontSize:52,fontWeight:900,color:C.white,
                      letterSpacing:"-0.04em",lineHeight:1,textShadow:`0 0 40px ${C.pink}55`}}>
                      ${usd(result.totalProrated)}
                    </p>
                    <p style={{...F,margin:"8px 0 0",fontSize:12,color:C.w20}}>
                      {result.info.remDays} of {result.info.totalDays} days remaining · {Math.round(result.pct*100)}% of cycle
                    </p>
                  </div>
                  <div style={{background:C.s2,border:`1px solid ${C.border}`,
                    borderRadius:12,padding:"12px 16px",textAlign:"right",minWidth:150}}>
                    <p style={{...F,margin:"0 0 4px",fontSize:9,fontWeight:700,
                      color:C.w20,letterSpacing:"0.12em",textTransform:"uppercase"}}>Next Billing</p>
                    <p style={{...F,margin:0,fontSize:14,fontWeight:800,color:C.white}}>{result.nextBillDate}</p>
                    <p style={{...F,margin:"4px 0 0",fontSize:12,fontWeight:800,color:C.sage}}>${usd(result.nextBillTotal)}</p>
                    <p style={{...F,margin:"2px 0 0",fontSize:10,color:C.w20}}>full cycle charge</p>
                  </div>
                </div>

                {/* Proration breakdown */}
                <div style={{background:C.s2,border:`1px solid ${C.border}`,borderRadius:12,padding:"4px 4px 0"}}>
                  {f.addTechs>0&&(
                    <ResultRow
                      label={`${f.addTechs} new tech seat${f.addTechs>1?"s":""} × $${result.techRate} × ${Math.round(result.pct*100)}%`}
                      sub={`${result.info.remDays} days remaining`}
                      value={result.proratedTechs} color={C.white}/>
                  )}
                  {f.addEndpointPacks>0&&(
                    <ResultRow
                      label={`${f.addEndpointPacks} endpoint pack${f.addEndpointPacks>1?"s":""} × ${ADDON_ENDPOINT}`}
                      sub="Full charge — no proration on add-on packs"
                      value={result.proratedEndpoint} color={C.aqua}/>
                  )}
                  {f.addNetworkPacks>0&&(
                    <ResultRow
                      label={`${f.addNetworkPacks} network pack${f.addNetworkPacks>1?"s":""} × ${ADDON_NETWORK}`}
                      sub="Full charge — no proration on add-on packs"
                      value={result.proratedNetwork} color={C.violet}/>
                  )}
                  <div style={{borderTop:`1px solid ${C.borderA}`,padding:"14px 0 10px",
                    display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                    <span style={{...F,fontSize:11,fontWeight:700,color:C.w20,
                      textTransform:"uppercase",letterSpacing:"0.1em",paddingLeft:0}}>Total Due Now</span>
                    <span style={{...F,fontSize:22,fontWeight:900,color:C.pink,paddingRight:0}}>${usd(result.totalProrated)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Formula */}
            <InfoBox color={C.sun}>
              <span style={{fontSize:14,flexShrink:0}}>◈</span>
              <span>
                <strong>Formula: </strong>
                (${result.techRate}/tech × {f.addTechs} new tech{f.addTechs>1?"s":""}) × ({result.info.remDays} ÷ {result.info.totalDays} days)
                = <strong>${usd(result.proratedTechs)}</strong>
                {f.addEndpointPacks>0||f.addNetworkPacks>0?" + add-on prorations":""}
              </span>
            </InfoBox>

            {/* Next bill breakdown */}
            <div style={{background:C.s1,border:`1px solid ${C.border}`,
              borderRadius:18,padding:24,boxShadow:"0 6px 28px rgba(0,0,0,0.4)"}}>
              <div style={{display:"flex",justifyContent:"space-between",
                alignItems:"flex-start",marginBottom:18}}>
                <div>
                  <h3 style={{...F,margin:"0 0 3px",fontSize:15,fontWeight:800,color:C.white}}>Next Full Bill</h3>
                  <p style={{...F,margin:0,fontSize:11,color:C.w20}}>What they'll be charged on {result.nextBillDate}</p>
                </div>
                <span style={{...F,fontSize:10,fontWeight:700,color:C.pink,
                  background:C.pinkBg,border:`1px solid ${C.pink}30`,
                  padding:"4px 12px",borderRadius:999,letterSpacing:"0.07em",textTransform:"uppercase"}}>
                  {f.tenure==="monthly"?"Monthly":"Annual"}
                </span>
              </div>

              <div style={{background:C.s2,border:`1px solid ${C.border}`,borderRadius:12,padding:"4px 4px 0"}}>
                <ResultRow
                  label={`${result.totalCurrentTechs} tech seat${result.totalCurrentTechs>1?"s":""} × $${result.techRate}`}
                  sub={`${result.includedEndpoints.toLocaleString()} endpoints included`}
                  value={result.fullTechs}/>
                {f.addEndpointPacks>0&&(
                  <ResultRow
                    label={`${f.addEndpointPacks} endpoint pack${f.addEndpointPacks>1?"s":""} × $${ADDON_ENDPOINT}`}
                    sub={`+${(f.addEndpointPacks*150).toLocaleString()} extra endpoints`}
                    value={result.totalEP} color={C.aqua}/>
                )}
                {f.addNetworkPacks>0&&(
                  <ResultRow
                    label={`${f.addNetworkPacks} network monitoring pack${f.addNetworkPacks>1?"s":""} × $${ADDON_NETWORK}`}
                    value={result.totalNM} color={C.violet}/>
                )}
                <div style={{borderTop:`1px solid ${C.borderA}`,padding:"14px 0 10px",
                  display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <span style={{...F,fontSize:11,fontWeight:700,color:C.w20,
                    textTransform:"uppercase",letterSpacing:"0.1em"}}>Total Next Bill</span>
                  <span style={{...F,fontSize:22,fontWeight:900,color:C.sage}}>${usd(result.nextBillTotal)}</span>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Watermark */}
        <div style={{marginTop:40,display:"flex",flexDirection:"column",alignItems:"center",gap:8}}>
          <div style={{height:1,width:80,background:`linear-gradient(90deg,transparent,${C.border},transparent)`}}/>
          <p style={{...F,margin:0,fontSize:11,color:C.w10,letterSpacing:"0.04em"}}>
            SuperOps · Subscription Billing · Proration by days remaining
          </p>
          <div style={{display:"inline-flex",alignItems:"center",gap:7,
            padding:"5px 14px",borderRadius:999,
            background:C.pinkBg,border:`1px solid ${C.pink}28`}}>
            <span style={{color:C.pink,fontSize:11}}>✦</span>
            <a href="https://www.linkedin.com/in/thejohnsonthomas" target="_blank" rel="noopener noreferrer"
              style={{...F,fontSize:11,fontWeight:600,textDecoration:"none",
                background:`linear-gradient(90deg,${C.pink},${C.pinkLt})`,
                WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>
              Built by thejohnsonthomas
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}