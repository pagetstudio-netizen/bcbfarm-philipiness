import{a as qt,b as $t,C as Ft,u as Ht,r as n,c as H,j as e,R as Bt,T as Gt,U as Wt,L as B,q as N}from"./index-Dhv2jAUA.js";import{u as k}from"./useMutation-Dwr-mVu7.js";import{E as re}from"./empty-state-5mdGmT8A.js";import{C as b}from"./chevron-left-YsTqZw_1.js";import{c as Ne}from"./createLucideIcon-DOZm-70n.js";import{C as Kt}from"./chevron-down-CEBhXfKR.js";import{L as y}from"./loader-circle-vuNWWM50.js";import{X as Yt}from"./x-DRfUiKe5.js";import{C as _t}from"./check-CveS4Wkz.js";import{P as ne,Z as Qt}from"./zap-CQh-zIJl.js";import{E as O}from"./external-link-fkN8EInf.js";import{R as ae}from"./refresh-cw-BWQGubW_.js";const je=Ne("CircleCheckBig",[["path",{d:"M21.801 10A10 10 0 1 1 17 3.335",key:"yps3ct"}],["path",{d:"m9 11 3 3L22 4",key:"1pflzl"}]]);const Vt=Ne("Earth",[["path",{d:"M21.54 15H17a2 2 0 0 0-2 2v4.54",key:"1djwo0"}],["path",{d:"M7 3.34V5a3 3 0 0 0 3 3a2 2 0 0 1 2 2c0 1.1.9 2 2 2a2 2 0 0 0 2-2c0-1.1.9-2 2-2h3.17",key:"1tzkfa"}],["path",{d:"M11 21.95V18a2 2 0 0 0-2-2a2 2 0 0 1-2-2v-1a2 2 0 0 0-2-2H2.05",key:"14pb5j"}],["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}]]);const Jt=Ne("Upload",[["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",key:"ih7n3h"}],["polyline",{points:"17 8 12 3 7 8",key:"t8dd8p"}],["line",{x1:"12",x2:"12",y1:"3",y2:"15",key:"widbto"}]]);function Xt(i){if(typeof i!="string"&&typeof i!="number")return null;let l=String(i).replace(/\D/g,"");return l.startsWith("00229")?l=l.slice(5):l.startsWith("229")&&(l=l.slice(3)),/^\d{8}$/.test(l)?`01${l}`:/^01\d{8}$/.test(l)?l:null}const Zt=["BJ","TG","CI","BF","CM"];function se(i,l,s){return i.startsWith(`00${l}`)&&i.length>s+2?i.slice(l.length+2):i.startsWith(l)&&i.length>s?i.slice(l.length):i}function Xe(i,l){if(typeof i!="string"&&typeof i!="number")return null;const s=String(i).replace(/\D/g,""),f=l.trim().toUpperCase();if(f==="BJ")return Xt(i);if(f==="TG"){const p=se(s,"228",8);return/^\d{8}$/.test(p)?p:null}if(f==="CI"){const p=se(s,"225",10);return/^0\d{9}$/.test(p)?p:null}if(f==="CM"){const p=se(s,"237",10);return/^[1-9]\d{8}$/.test(p)||/^0\d{9}$/.test(p)?p:null}if(f==="BF"){const p=se(s,"226",8);return p.length>=6&&p.length<=12?p:null}return null}const Ze="#367C2B",er="#25591C",g=`linear-gradient(112deg, ${Ze} 0%, ${er} 100%)`;function Nr(){const{user:i,refreshUser:l}=qt(),{toast:s}=$t(),f=Ft(),[,p]=Ht(),[d,o]=n.useState("amount"),[h,et]=n.useState(null),[tr,rr]=n.useState(null),[c,C]=n.useState(""),[w,Ce]=n.useState(""),[G,M]=n.useState(!1),[ie,tt]=n.useState(!1),rt=n.useRef(null),W=n.useRef(null),[oe,ke]=n.useState(i?.phone||""),[Pe,Se]=n.useState(""),[ce,Ee]=n.useState(""),[E,nt]=n.useState(i?.country||""),[le,at]=n.useState(""),[v,A]=n.useState(null),[R,K]=n.useState(null),[de,Y]=n.useState(""),[st,pe]=n.useState(""),[he,ue]=n.useState(""),[Te,it]=n.useState(""),[nr,ot]=n.useState(""),[ct,lt]=n.useState(""),[ze,U]=n.useState(""),[Ie,j]=n.useState(!1),[dt,pt]=n.useState(i?.country||""),[_,ht]=n.useState(""),[D,Oe]=n.useState(""),[L,Q]=n.useState(null),[xe,Me]=n.useState(""),[me,Ae]=n.useState(""),[ar,Re]=n.useState(""),[ut,xt]=n.useState(""),[sr,V]=n.useState(""),[Ue,q]=n.useState(!1),u=w;n.useEffect(()=>{if(!ie)return;const t=window.setTimeout(()=>{p(`/robotpay?amount=${encodeURIComponent(Number(c))}&country=${encodeURIComponent(w)}`)},850);return()=>window.clearTimeout(t)},[ie,c,w,p]);const{data:De=[],isLoading:mt}=H({queryKey:["/api/countries"]}),m=De.find(t=>t.code===u&&t.isActive)?.currency||"PHP",{data:x}=H({queryKey:["/api/settings"]}),$=parseInt(x?.minDeposit||"4000"),gt=Array.from(new Set([$,3500,7e3,15e3,3e4,5e4,1e5,2e5,5e5])).filter(t=>Number.isFinite(t)&&t>=$).sort((t,r)=>t-r);x?.sendavapayEnabled,x?.sendavapayChannelName;const ft=x?.westpayEnabled==="true",J=x?.westpayChannelName||"WestPay",Le=x?.westpayCountries||"",bt=ft&&(!Le||Le.split(",").map(t=>t.trim()).includes(u)),yt=(x?.ppayprosPayinCountries??"BJ").split(",").map(t=>t.trim().toUpperCase()),qe=Zt.includes(u.toUpperCase())&&yt.includes(u.toUpperCase())&&x?.ppayprosPayinEnabled==="true"&&(u.toUpperCase()!=="CI"||x?.ppayprosPayinCiConfirmed==="true"),wt=x?.inpayEnabled==="true",vt=x?.inpayChannelName||"InPay",jt=x?.inpayCountries||"",$e=wt&&jt.split(",").map(t=>t.trim().toUpperCase()).includes(u.toUpperCase()),Nt=x?.ashtechEnabled==="true",Fe=x?.ashtechChannelName||"AshtechPay",X=x?.ashtechCountries||"",Ct=!X||X.split(",").map(t=>t.trim().toUpperCase()).includes(u.toUpperCase()),kt=Nt&&Ct,T=De.filter(t=>t.isActive),F=T.find(t=>t.code===w),He=X?X.split(",").map(t=>t.trim().toUpperCase()).filter(Boolean):null;n.useEffect(()=>{if(!G)return;const t=document.activeElement instanceof HTMLElement?document.activeElement:null,r=document.body,a=document.documentElement,P=r.style.overflow,ee=a.style.overflow,Ut=r.style.overscrollBehavior,Dt=a.style.overscrollBehavior,Lt=window.requestAnimationFrame(()=>W.current?.focus());r.style.overflow="hidden",a.style.overflow="hidden",r.style.overscrollBehavior="none",a.style.overscrollBehavior="none";const Qe=S=>{if(S.key==="Escape"){S.preventDefault(),M(!1);return}if(S.key!=="Tab")return;const te=Array.from(W.current?.querySelectorAll("button:not([disabled])")||[]);if(!te.length)return;const Ve=te[0],Je=te[te.length-1];S.shiftKey&&(document.activeElement===Ve||document.activeElement===W.current)?(S.preventDefault(),Je.focus()):!S.shiftKey&&document.activeElement===Je&&(S.preventDefault(),Ve.focus())};return document.addEventListener("keydown",Qe),()=>{window.cancelAnimationFrame(Lt),document.removeEventListener("keydown",Qe),r.style.overflow=P,a.style.overflow=ee,r.style.overscrollBehavior=Ut,a.style.overscrollBehavior=Dt,t?.focus()}},[G]);const{data:or=[],isLoading:cr}=H({queryKey:["/api/payment-numbers",u],queryFn:async()=>{const t=await fetch(`/api/payment-numbers?country=${u}`,{credentials:"include"});if(!t.ok)throw new Error("Error");return t.json()},enabled:!!u}),{data:Pt,isLoading:St}=H({queryKey:["/api/sendavapay/operators",E],queryFn:async()=>{const t=await fetch(`/api/sendavapay/operators/${E}`,{credentials:"include"});if(!t.ok)throw new Error("Error");return t.json()},enabled:d==="sv-operator"&&!!E}),Be=(Pt?.data||[]).filter(t=>t.status==="online"),{data:Et=[],isLoading:Tt,isError:Ge,refetch:zt}=H({queryKey:["/api/ashtechpay/countries"],queryFn:async()=>{const t=await fetch("/api/ashtechpay/countries",{credentials:"include"});if(!t.ok)throw new Error("Could not load payment operators.");return t.json()},enabled:d==="ashtech-operator"&&kt}),Z=Et.filter(t=>T.some(r=>r.code.toUpperCase()===t.code.toUpperCase())&&(!He||He.includes(t.code.toUpperCase()))),We=Z.find(t=>t.code.trim().toUpperCase()===dt.trim().toUpperCase())||Z[0],Ke=We?.code||"",Ye=We?.operators||[];n.useEffect(()=>{if(d!=="sv-waiting"||!R||!Ie)return;const t=setInterval(async()=>{try{const a=await(await fetch(`/api/deposits/${R}/sendavapay-status`,{credentials:"include"})).json();U(a.status),a.status==="approved"?(clearInterval(t),j(!1),s({title:"Payment confirmed",description:"Your balance has been credited."}),l(),f.invalidateQueries({queryKey:["/api/deposits/history"]}),o("amount"),C(""),A(null),K(null),Y(""),pe(""),ue(""),U("")):a.status==="rejected"&&(clearInterval(t),j(!1),s({title:"Payment failed",description:"The payment was declined or cancelled.",variant:"destructive"}),o("sv-operator"))}catch{}},5e3);return()=>clearInterval(t)},[d,R,Ie]),n.useEffect(()=>{if(d!=="ashtech-waiting"||!L||!Ue)return;const t=setInterval(async()=>{try{const a=await(await fetch(`/api/deposits/${L}/ashtechpay-status`,{credentials:"include"})).json();V(a.status),a.status==="approved"?(clearInterval(t),q(!1),s({title:"Payment confirmed",description:"Your balance has been credited."}),l(),f.invalidateQueries({queryKey:["/api/deposits/history"]}),o("amount"),C(""),Q(null),V("")):a.status==="rejected"&&(clearInterval(t),q(!1),s({title:"Payment failed",description:"The payment was declined or cancelled.",variant:"destructive"}),o("ashtech-operator"))}catch{}},5e3);return()=>clearInterval(t)},[d,L,Ue]);const ge=k({mutationFn:async()=>{if(!h)throw new Error("No payment number selected.");const t=await N("POST","/api/deposits",{amount:Number(c),accountName:i?.fullName||"",accountNumber:oe,paymentMethod:h.operatorName,country:u,paymentNumberId:h.id,channelName:h.paymentLink?`${h.operatorName} - Lien de paiement`:`${h.operatorName} - ${h.phone}`,paymentMessage:Pe||null,reference:ce||null});if(!t.ok){const r=await t.json();throw new Error(r.message||"Error")}return t.json()},onSuccess:t=>{s(t.telegramNotificationSent===!1?{title:"Deposit recorded",description:"The administrator notification failed. Do not pay again; contact support with your reference.",variant:"destructive"}:{title:"Request submitted",description:"Your deposit is awaiting review."}),f.invalidateQueries({queryKey:["/api/deposits/history"]}),l(),o("amount"),et(null),C(""),ke(i?.phone||""),Se(""),Ee("")},onError:t=>s({title:"Error",description:t.message,variant:"destructive"})}),[lr,It]=n.useState(null),[dr,Ot]=n.useState("");n.useEffect(()=>{const t=new URLSearchParams(window.location.search),r=t.get("wp_status"),a=t.get("wp_depositId");r&&(Ot(r),a&&It(parseInt(a)),window.history.replaceState({},"","/deposit"),r==="success"&&(s({title:"Payment confirmation pending",description:"Your deposit will be credited after payment is confirmed."}),f.invalidateQueries({queryKey:["/api/deposits/history"]})))},[]),n.useEffect(()=>{new URLSearchParams(window.location.search).get("ppaypros_status")==="returned"&&(window.history.replaceState({},"","/deposit"),s({title:"Payment response received",description:"Your balance will be credited only after the payment is confirmed."}),f.invalidateQueries({queryKey:["/api/deposits/history"]}))},[]);const z=k({mutationFn:async()=>{const t=await N("POST","/api/deposits",{amount:Number(c),accountName:i?.fullName||"",accountNumber:i?.phone||"",paymentMethod:"WestPay",country:u,useWestpay:!0});if(!t.ok){const r=await t.json();throw new Error(r.message||"WestPay error")}return t.json()},onSuccess:t=>{t.westpayUrl&&(window.location.href=t.westpayUrl)},onError:t=>s({title:"WestPay error",description:t.message,variant:"destructive"})}),fe=k({mutationFn:async()=>{const t=u.trim().toUpperCase();if(i?.country?.trim().toUpperCase()!==t)throw new Error("The selected payment country must match your account country.");const r=Xe(i?.phone,t);if(!r)throw new Error("The phone number on your account is invalid.");const a=await N("POST","/api/deposits",{amount:Number(c),accountName:i?.fullName||"",accountNumber:r,paymentMethod:"PPayPros",country:u,usePpaypros:!0});if(!a.ok){const P=await a.json(),ee=String(P.message||"");throw new Error(/ppaypros/i.test(ee)?"Could not prepare the payment. Try again or contact support.":ee||"Could not prepare the payment.")}return a.json()},onSuccess:t=>{t.ppayprosUrl?window.location.assign(t.ppayprosUrl):s({title:"Payment link unavailable",description:"Could not retrieve the payment link. Try again or contact support.",variant:"destructive"})},onError:t=>{const r=/signature verification failed/i.test(String(t.message||"")),a=/ppaypros/i.test(String(t.message||""));s({title:r?"Payment declined":"Payment error",description:r?"A configuration error prevented payment. Try again later or contact support.":a?"Could not prepare the payment. Try again or contact support.":t.message,variant:"destructive"})}}),be=k({mutationFn:async()=>{const t=await N("POST","/api/deposits",{amount:Number(c),accountName:i?.fullName||"",accountNumber:i?.phone||"",paymentMethod:"InPay",country:u,useInpay:!0});if(!t.ok){const r=await t.json();throw new Error(r.message||"InPay error")}return t.json()},onSuccess:t=>{t.inpayUrl&&(window.location.href=t.inpayUrl)},onError:t=>s({title:`Erreur ${vt}`,description:t.message,variant:"destructive"})}),I=k({mutationFn:async t=>{if(!D||!_.trim())throw new Error("Select an operator and enter your phone number.");const r=await N("POST","/api/ashtechpay/collect",{amount:Number(c),country:Ke,operator:D,phone:_.trim(),depositId:L||void 0,otp:t||void 0});if(!r.ok){const a=await r.json();throw new Error(a.message||"AshtechPay error")}return r.json()},onSuccess:t=>{Q(t.depositId),Re(t.message||""),Ae(t.ussdCode||""),t.waveUrl?(xt(t.waveUrl),o("ashtech-redirect")):t.requiresOtp?o("ashtech-otp"):(q(!0),V(t.status||"pending"),o("ashtech-waiting"))},onError:t=>{if(t.data?.requiresOtp){Q(t.data.depositId||L),Ae(t.data.ussdCode||""),Re(t.message||"Dial the displayed code, then enter the OTP."),Me(""),o("ashtech-otp");return}s({title:`Erreur ${Fe}`,description:t.message,variant:"destructive"})}}),ye=k({mutationFn:async()=>{if(!v)throw new Error("Select an operator.");const t=await N("POST","/api/sendavapay/create",{amount:Number(c),country:E,operatorId:v.id,operatorName:v.name,payerPhone:le});if(!t.ok){const P=await t.json();throw new Error(P.message||"Could not create the payment.")}const r=await t.json();K(r.depositId),Y(r.paymentToken);const a=await N("POST","/api/sendavapay/initiate",{paymentToken:r.paymentToken,payerCountry:E,operatorId:v.id,depositId:r.depositId,payerPhone:le});if(!a.ok){const P=await a.json();throw new Error(P.message||"Could not start payment.")}return a.json()},onSuccess:t=>{const r=v?.name?.toLowerCase().includes("wave");t.requiresRedirect&&t.redirectUrl&&r?(lt(t.redirectUrl),o("sv-redirect")):t.requiresRedirect&&!r?(j(!0),o("sv-waiting")):t.requiresOtp&&t.otpToken?(pe(t.otpToken),it(t.ussdCode||""),ot(t.message||""),o("sv-otp")):t.success?(j(!0),o("sv-waiting")):s({title:"Error",description:t.error||t.message||"Payment error",variant:"destructive"})},onError:t=>s({title:"Error",description:t.message,variant:"destructive"})}),we=k({mutationFn:async()=>{if(!de)throw new Error("Token de paiement manquant");const t=await N("POST","/api/sendavapay/retry",{paymentToken:de,depositId:R});if(!t.ok){const r=await t.json();throw new Error(r.message||"Retry error")}return t.json()},onSuccess:()=>{ue(""),pe(""),U(""),j(!1),o("sv-operator"),s({title:"Ready to retry",description:"Select an operator and try the payment again."})},onError:t=>s({title:"Retry error",description:t.message,variant:"destructive"})}),ve=k({mutationFn:async()=>{const t=await N("POST","/api/sendavapay/submit-otp",{otpToken:st,otp:he,depositId:R});if(!t.ok){const r=await t.json();throw new Error(r.message||"OTP error")}return t.json()},onSuccess:()=>{j(!0),o("sv-waiting")},onError:t=>s({title:"OTP error",description:t.message,variant:"destructive"})}),Mt=()=>{if(!c||Number(c)<$){s({title:"Montant invalide",description:`The minimum deposit is ${$.toLocaleString("en-PH")} ${m}.`,variant:"destructive"});return}if($e&&(!Number.isInteger(Number(c))||Number(c)%5!==0)){s({title:"Montant InPay invalide",description:"Enter a whole amount, for example 300, 305, or 310 PHP.",variant:"destructive"});return}if(qe&&!Number.isInteger(Number(c))){s({title:"Montant invalide",description:"Enter a whole amount in PHP for this payment.",variant:"destructive"});return}_e()},_e=()=>{if(!w){s({title:"Country required",description:"Select the country you are paying from.",variant:"destructive"});return}if(qe){if(i?.country?.toUpperCase()!==u.toUpperCase()){s({title:"Account country mismatch",description:"The payment country must match the country on your account.",variant:"destructive"});return}if(!Xe(i?.phone,u)){s({title:"Invalid account number",description:"The saved number does not match the format required for this country. Check your account details.",variant:"destructive"});return}fe.mutate();return}if($e){be.mutate();return}if(bt){z.mutate();return}tt(!0)},At=t=>{const r=t.toLowerCase();return r.includes("tmoney")||r.includes("t-money")?"/operators/tmoney.png":r.includes("moov")?"/operators/moov.jpg":r.includes("orange")?"/operators/orange.png":r.includes("mtn")?"/operators/mtn.png":r.includes("airtel")?"/operators/airtel.png":r.includes("wave")?"/operators/wave.png":null},Rt=()=>{if(!oe.trim()){s({title:"Phone number required",description:"Enter the number you paid from.",variant:"destructive"});return}if(!ce.trim()){s({title:"Reference required",description:"Enter the transaction reference or ID.",variant:"destructive"});return}ge.mutate()};return i?ie?e.jsxs("div",{className:"fixed inset-0 z-[100] flex h-[100dvh] w-full items-center justify-center overflow-hidden bg-[#eeeeee]",role:"status","aria-label":"Loading payment",children:[e.jsx("svg",{viewBox:"0 0 48 48",className:"h-11 w-11 animate-spin","aria-hidden":"true",children:e.jsxs("g",{stroke:"#173956",strokeWidth:"4",strokeLinecap:"round",children:[e.jsx("path",{d:"M24 5v7",opacity:".35"}),e.jsx("path",{d:"M37.4 10.6l-5 5",opacity:".45"}),e.jsx("path",{d:"M43 24h-7",opacity:".55"}),e.jsx("path",{d:"M37.4 37.4l-5-5",opacity:".65"}),e.jsx("path",{d:"M24 43v-7",opacity:".75"}),e.jsx("path",{d:"M10.6 37.4l5-5",opacity:".85"}),e.jsx("path",{d:"M5 24h7",opacity:".95"}),e.jsx("path",{d:"M10.6 10.6l5 5"})]})}),e.jsx("span",{className:"sr-only",children:"Chargement…"})]}):d==="amount"?e.jsxs(e.Fragment,{children:[e.jsxs("main",{className:"recharge-reference min-h-screen bg-[#f7f6f3]",children:[e.jsx("style",{children:`
        .recharge-reference {
          color: #202124;
          font-family: Inter, Arial, sans-serif;
        }
        .recharge-reference .recharge-screen {
          width: 100%;
          max-width: 500px;
          min-height: 100vh;
          margin: 0 auto;
          overflow: hidden;
          padding-bottom: 28px;
          background: #f7f6f3;
        }
        .recharge-reference .recharge-topbar {
          position: relative;
          display: flex;
          height: 44px;
          align-items: center;
          justify-content: flex-start;
          background: transparent;
          color: white;
        }
        .recharge-reference .recharge-back {
          position: absolute;
          top: 2px;
          left: 15px;
          display: grid;
          width: 40px;
          height: 40px;
          place-items: center;
          padding: 0;
          border: 0;
          background: transparent;
          color: white;
        }
        .recharge-reference .recharge-brand {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 20px;
          font-weight: 500;
        }
        .recharge-reference .brand-mark {
          width: 28px;
          height: 28px;
          border-radius: 50%;
          object-fit: cover;
        }
        .recharge-reference .history-button {
          position: absolute;
          top: 8px;
          right: 14px;
          display: grid;
          width: 42px;
          height: 42px;
          place-items: center;
          border: 0;
          border-radius: 50%;
          background: rgba(255,255,255,.15);
        }
        .recharge-reference .recharge-hero {
          position: relative;
          display: flex;
          height: 124px;
          align-items: center;
          margin: 16px 18px 0;
          padding: 0 18px;
          overflow: hidden;
          border: 2px solid rgba(255,255,255,.8);
          border-radius: 24px 24px 0 0;
          background: ${g};
          color: white;
        }
        .recharge-reference .minimum-label {
          position: relative;
          z-index: 1;
          max-width: 75%;
          font-size: 16px;
          font-weight: 500;
          line-height: 1.4;
        }
        .recharge-reference .gift-illustration {
          position: absolute;
          right: 12px;
          bottom: -8px;
          font-size: 76px;
          line-height: 1;
          filter: drop-shadow(0 3px 2px rgba(0,0,0,.18));
          pointer-events: none;
        }
        .recharge-reference .balance-card {
          position: relative;
          z-index: 1;
          display: flex;
          min-height: 96px;
          align-items: center;
          justify-content: center;
          margin: -23px 18px 20px;
          border-radius: 24px;
          background: white;
          box-shadow: 0 2px 8px rgba(24,37,49,.04);
          color: #777;
          font-size: 17px;
        }
        .recharge-reference .balance-value {
          margin-left: 7px;
          color: #df8a12;
          font-size: 22px;
          font-weight: 700;
        }
        .recharge-reference .amount-panel {
          margin: 0 18px 18px;
          padding: 12px 14px;
          border-radius: 15px;
          background: white;
        }
        .recharge-reference .amount-heading {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 2px 0 8px;
          border-bottom: 1px solid #dedede;
          color: #292929;
          font-size: 17px;
          font-weight: 500;
        }
        .recharge-reference .amount-heading-icon {
          display: block;
          flex: 0 0 auto;
          width: 28px;
          height: 28px;
          object-fit: contain;
          filter: invert(1) grayscale(1) contrast(1.2);
        }
        .recharge-reference .preset-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 6px 8px;
          margin-top: 10px;
        }
        .recharge-reference .preset {
          min-width: 0;
          height: 46px;
          border: 1px solid #a8a8a8;
          border-radius: 7px;
          background: white;
          color: #343434;
          font-size: 18px;
          font-weight: 500;
        }
        .recharge-reference .preset.active {
          border-color: ${Ze};
          background: ${g};
          color: white;
          box-shadow: 0 2px 4px rgba(0,84,145,.15);
        }
        .recharge-reference .amount-input {
          display: flex;
          height: 48px;
          align-items: center;
          overflow: hidden;
          margin-top: 10px;
          border: 1px solid #c9c9c9;
          border-radius: 5px;
          background: white;
        }
        .recharge-reference .amount-input input {
          width: 100%;
          height: 100%;
          min-width: 0;
          padding: 0 12px;
          border: 0;
          outline: 0;
          color: #30323b;
          background: transparent;
          font-size: 17px;
        }
        .recharge-reference .amount-input input::placeholder { color: #777; opacity: 1; }
        .recharge-reference .currency-prefix {
          flex: 0 0 auto;
          padding: 0 10px 0 13px;
          color: #30323b;
          font-size: 18px;
        }
        .recharge-reference .country-panel {
          margin: 0 18px 16px;
          padding: 14px;
          border-radius: 15px;
          background: white;
        }
        .recharge-reference .country-label {
          display: block;
          margin-bottom: 8px;
          color: #292929;
          font-size: 15px;
          font-weight: 600;
        }
        .recharge-reference .country-select {
          width: 100%;
          height: 48px;
          padding: 0 12px;
          border: 1px solid #c9c9c9;
          border-radius: 6px;
          background: white;
          color: #30323b;
          font-size: 15px;
        }
        .recharge-reference .continue {
          display: flex;
          width: calc(100% - 36px);
          height: 60px;
          align-items: center;
          justify-content: center;
          margin: 0 auto 16px;
          border: 0;
          border-radius: 32px;
          background: ${g};
          color: white;
          font-size: 21px;
          font-weight: 500;
          box-shadow: 0 3px 5px rgba(233,168,0,.35);
        }
        .recharge-reference .continue:disabled {
          cursor: not-allowed;
          opacity: .55;
        }
        .recharge-reference .instructions {
          margin: 0 18px;
          padding: 17px 14px 14px;
          border-radius: 15px;
          background: white;
          color: #292929;
        }
        .recharge-reference .instructions-title {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 10px;
          font-size: 16px;
          font-weight: 700;
        }
        .recharge-reference .instruction {
          margin: 0 0 10px;
          font-size: 15px;
          font-weight: 400;
          line-height: 1.45;
        }
        .recharge-reference .instruction:last-child { margin-bottom: 0; }
        .recharge-reference .instruction-number { font-weight: 500; }
        @media (max-width: 380px) {
          .recharge-reference .amount-panel,
          .recharge-reference .country-panel,
          .recharge-reference .instructions { margin-right: 14px; margin-left: 14px; }
          .recharge-reference .preset-grid { gap: 6px; }
          .recharge-reference .preset { height: 44px; font-size: 17px; }
          .recharge-reference .continue { width: calc(100% - 28px); }
          .recharge-reference .instructions { padding: 15px 12px; }
        }

        .recharge-reference {
          color: #f5f0e3;
          background: #111111;
          font-family: Georgia, "Times New Roman", serif;
        }
        .recharge-reference .recharge-screen {
          width: 100%;
          max-width: 512px;
          min-height: 100vh;
          padding: 24px 0 28px;
          overflow-x: hidden;
          background: #111111;
        }
        .recharge-reference .recharge-top-row {
          display: grid;
          grid-template-columns: 34.5% 57.5%;
          column-gap: 4%;
          align-items: start;
          width: 100%;
          margin: 0 0 26px 4%;
        }
        .recharge-reference .balance-summary {
          display: flex;
          min-width: 0;
          flex-direction: column;
          align-items: flex-start;
          padding-top: 16px;
        }
        .recharge-reference .balance-label {
          color: #d7d4d0;
          font-size: clamp(15px, 3.2vw, 17px);
          line-height: 1.2;
        }
        .recharge-reference .balance-summary .balance-value {
          margin: 7px 0 0;
          color: #f4f0e9;
          font-size: clamp(17px, 3.6vw, 19px);
          line-height: 1.2;
          font-weight: 700;
        }
        .recharge-reference .wallet-link {
          display: flex;
          width: 132px;
          max-width: 100%;
          min-height: 46px;
          align-items: center;
          margin-top: 24px;
          padding: 6px 12px;
          border-radius: 24px;
          background: #24232f;
          color: #f4f0e3;
          font-size: clamp(16px, 3.5vw, 18px);
          font-weight: 700;
          line-height: 1;
          text-decoration: none;
        }
        .recharge-reference .amount-panel {
          margin: 0 4% 18px;
          padding: 26px 2.75% 20px;
          border-radius: 24px;
          background: #24232f;
          color: #f7f0dc;
        }
        .recharge-reference .preset-grid {
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 25px 7.5%;
          margin-top: 0;
        }
        .recharge-reference .preset {
          height: clamp(46px, 10.55vw, 54px);
          border: 0;
          border-radius: 999px;
          background: #fff0c8;
          color: #302b24;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(16px, 3.5vw, 18px);
          font-weight: 400;
        }
        .recharge-reference .preset.active {
          border: 0;
          background: #e9c45e;
          color: #302b24;
          box-shadow: none;
        }
        .recharge-reference .amount-input {
          height: clamp(58px, 12.9vw, 66px);
          margin-top: 25px;
          border: 0;
          border-radius: 999px;
          background: #fff0c8;
        }
        .recharge-reference .amount-input input {
          padding: 0 16px 0 4px;
          color: #292722;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(17px, 3.5vw, 19px);
          font-weight: 700;
        }
        .recharge-reference .amount-input input::placeholder {
          color: #817b70;
          font-weight: 400;
        }
        .recharge-reference .currency-prefix {
          padding: 0 12px 0 20px;
          color: #292722;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(16px, 3.3vw, 18px);
          font-weight: 700;
        }
        .recharge-reference .country-panel {
          margin: 22px 0 0;
          padding: 0;
          border-radius: 0;
          background: transparent;
        }
        .recharge-reference .country-label {
          margin-bottom: 12px;
          color: #f5f0e3;
          font-size: clamp(16px, 3.5vw, 18px);
          font-weight: 400;
        }
        .recharge-reference .country-select {
          height: 48px;
          padding: 0 42px 0 18px;
          appearance: none;
          border: 0;
          border-radius: 999px;
          background-color: #fff0c8;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23302b24' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
          background-repeat: no-repeat;
          background-position: right 18px center;
          color: #302b24;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(15px, 3.2vw, 17px);
        }
        .recharge-reference .continue {
          width: 100%;
          height: clamp(58px, 12.9vw, 66px);
          margin: 58px 0 0;
          border: 0;
          border-radius: 999px;
          background: #e9c45e;
          color: #302b24;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(18px, 3.7vw, 20px);
          font-weight: 700;
          box-shadow: none;
        }
        .recharge-reference .continue:disabled {
          opacity: .58;
        }
        .recharge-reference .instructions {
          margin: 24px 0 0;
          padding: 0;
          border-radius: 0;
          background: transparent;
          color: #f5f0e3;
        }
        .recharge-reference .instructions-title {
          margin: 0 0 16px;
          color: #f4f0e3;
          font-size: clamp(17px, 3.5vw, 19px);
          font-weight: 700;
          line-height: 1.3;
        }
        .recharge-reference .instructions-subtitle {
          display: flex;
          align-items: center;
          gap: 7px;
          margin: 0 0 20px;
          color: #f1d11b;
          font-size: clamp(17px, 3.5vw, 19px);
          font-weight: 700;
        }
        .recharge-reference .instructions-subtitle svg {
          width: 20px;
          height: 20px;
          flex: 0 0 auto;
        }
        .recharge-reference .instruction {
          margin: 0 0 14px;
          color: #f3f0ed;
          font-size: clamp(15px, 3.5vw, 18px);
          line-height: 1.48;
        }
        .recharge-reference .instruction-number {
          color: #f1d11b;
          font-weight: 700;
        }
        .recharge-reference .instruction strong {
          color: #f1d11b;
          font-weight: 700;
        }
        @media (max-width: 380px) {
          .recharge-reference .amount-panel {
            margin-right: 4%;
            margin-left: 4%;
            padding-right: 2.75%;
            padding-left: 2.75%;
          }
          .recharge-reference .preset-grid {
            gap: 20px 6%;
          }
          .recharge-reference .continue {
            width: 100%;
          }
        }

        .recharge-reference {
          min-height: 100vh;
          overflow-x: hidden;
          background: #000;
          color: #f4f0e8;
          font-family: Georgia, "Times New Roman", serif;
        }
        .recharge-reference .recharge-screen {
          position: relative;
          isolation: isolate;
          width: 100%;
          max-width: 432px;
          min-height: 100vh;
          margin: 0 auto;
          overflow: hidden;
          padding: 0 0 28px;
          background:
            radial-gradient(ellipse at 100% 78%, rgba(108, 75, 26, .18), transparent 34%),
            #000;
        }
        .recharge-reference .recharge-screen::before {
          position: absolute;
          z-index: 0;
          top: 0;
          right: 0;
          left: 0;
          height: 250px;
          background:
            repeating-linear-gradient(90deg, transparent 0 28px, rgba(231, 209, 170, .08) 29px 30px, transparent 31px 57px),
            repeating-linear-gradient(90deg, transparent 0 8px, rgba(231, 209, 170, .13) 9px, transparent 10px 16px),
            linear-gradient(151deg, transparent 0 40%, rgba(203, 171, 111, .08) 40.2%, transparent 41%),
            radial-gradient(ellipse at 76% 0%, rgba(124, 87, 41, .42), transparent 47%),
            linear-gradient(180deg, #191309 0%, #090806 79%, transparent 100%);
          pointer-events: none;
          content: "";
        }
        .recharge-reference .recharge-screen > * {
          position: relative;
          z-index: 1;
        }
        .recharge-reference .recharge-topbar {
          position: relative;
          display: flex;
          height: 44px;
          align-items: center;
          justify-content: center;
          background: transparent;
          color: #fff;
        }
        .recharge-reference .recharge-back {
          top: 2px;
          left: 6px;
          width: 38px;
          height: 40px;
          color: #fff;
          cursor: pointer;
        }
        .recharge-reference .recharge-back svg {
          width: 25px;
          height: 25px;
          stroke-width: 1.7;
        }
        .recharge-reference .recharge-page-title {
          margin: 0;
          color: #f7f4ee;
          font-family: Georgia, "Times New Roman", serif;
          font-size: 20px;
          font-weight: 700;
          line-height: 1;
        }
        .recharge-reference .balance-card {
          position: relative;
          display: flex;
          min-height: 85px;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 4px;
          margin: 16px 3% 13px;
          border: 0;
          border-radius: 11px;
          padding: 8px 12px;
          background: linear-gradient(105deg, #dfb332 0%, #ffdc79 100%);
          box-shadow: none;
          color: #17130b;
        }
        .recharge-reference .balance-card .balance-value {
          margin: 0;
          color: #15120d;
          font-size: clamp(21px, 5.3vw, 24px);
          font-weight: 700;
          line-height: 1.1;
        }
        .recharge-reference .balance-card .balance-label {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          color: #332917;
          font-size: clamp(14px, 3.6vw, 16px);
          line-height: 1.1;
        }
        .recharge-reference .balance-label img {
          display: block;
          width: 18px;
          height: 18px;
          object-fit: contain;
        }
        .recharge-reference .amount-panel {
          margin: 0 8px;
          border: 0;
          border-radius: 0;
          padding: 0 0 2px;
          background: transparent;
          color: #f4f0e8;
        }
        .recharge-reference .amount-heading {
          display: flex;
          min-height: 28px;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 0 5px;
          border: 0;
          color: #e0bb50;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(16px, 4.35vw, 19px);
          font-weight: 400;
          line-height: 1.15;
        }
        .recharge-reference .amount-heading-balance {
          flex: 0 0 auto;
          font-size: clamp(14px, 3.9vw, 17px);
        }
        .recharge-reference .preset-grid {
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 14px 5%;
          margin-top: 15px;
        }
        .recharge-reference .preset {
          min-width: 0;
          height: 42px;
          overflow: hidden;
          border: 1px solid #33312c;
          border-radius: 7px;
          padding: 0 3px;
          background: rgba(0, 0, 0, .68);
          color: #e1e1e1;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(13px, 3.45vw, 15px);
          font-weight: 400;
          line-height: 1;
          white-space: nowrap;
          cursor: pointer;
          transition: background-color 120ms ease, border-color 120ms ease;
        }
        .recharge-reference .preset.active {
          border-color: #f1cd68;
          background: linear-gradient(105deg, #dfb332 0%, #ffdc79 100%);
          color: #211a0d;
          box-shadow: none;
          font-weight: 700;
        }
        .recharge-reference .amount-input {
          height: 49px;
          margin-top: 22px;
          border: 0;
          border-radius: 12px;
          background: #f4f3f1;
        }
        .recharge-reference .amount-input input {
          min-width: 0;
          padding: 0 12px 0 4px;
          color: #211e18;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(16px, 4vw, 18px);
          font-weight: 700;
        }
        .recharge-reference .amount-input input::placeholder {
          color: #77736c;
          font-weight: 400;
        }
        .recharge-reference .currency-prefix {
          padding: 0 10px 0 17px;
          color: #d5a938;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(15px, 3.8vw, 17px);
          font-weight: 700;
          white-space: nowrap;
        }
        .recharge-reference .country-panel {
          margin: 12px 0 0;
          border: 0;
          border-radius: 0;
          padding: 0;
          background: transparent;
        }
        .recharge-reference .country-select-button {
          display: flex;
          width: 100%;
          min-height: 48px;
          align-items: center;
          gap: 11px;
          border: 1px solid rgba(221, 185, 79, .48);
          border-radius: 10px;
          padding: 6px 13px;
          background: rgba(29, 25, 19, .8);
          color: #f4efe4;
          text-align: left;
          cursor: pointer;
          transition: border-color 120ms ease, background-color 120ms ease;
        }
        .recharge-reference .country-select-button:hover {
          border-color: #e0bb50;
          background: rgba(43, 36, 24, .92);
        }
        .recharge-reference .country-select-icon {
          width: 21px;
          height: 21px;
          flex: 0 0 auto;
          color: #dfbb58;
          stroke-width: 1.8;
        }
        .recharge-reference .country-select-copy {
          display: flex;
          min-width: 0;
          flex: 1;
          flex-direction: column;
          gap: 2px;
        }
        .recharge-reference .country-label {
          display: block;
          margin: 0;
          color: #a9a39a;
          font-family: Georgia, "Times New Roman", serif;
          font-size: 12px;
          font-weight: 400;
          line-height: 1.1;
        }
        .recharge-reference .country-selected-value {
          overflow: hidden;
          color: #f3eee4;
          font-family: Georgia, "Times New Roman", serif;
          font-size: 15px;
          line-height: 1.2;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .recharge-reference .country-select-chevron {
          width: 19px;
          height: 19px;
          flex: 0 0 auto;
          color: #dfbb58;
        }
        .recharge-reference .continue {
          display: flex;
          width: 100%;
          height: 48px;
          align-items: center;
          justify-content: center;
          gap: 8px;
          margin: 16px 0 0;
          border: 0;
          border-radius: 10px;
          background: linear-gradient(105deg, #dfb332 0%, #ffdc79 100%);
          color: #17130b;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(16px, 4.3vw, 18px);
          font-weight: 700;
          box-shadow: none;
          cursor: pointer;
          transition: filter 120ms ease, transform 120ms ease;
        }
        .recharge-reference .continue:hover:not(:disabled) {
          filter: brightness(1.05);
        }
        .recharge-reference .continue:active:not(:disabled) {
          transform: translateY(1px);
        }
        .recharge-reference .continue:disabled {
          cursor: not-allowed;
          opacity: .82;
        }
        .recharge-reference .continue-loader {
          width: 17px;
          height: 17px;
          animation: deposit-button-spin .9s linear infinite;
        }
        .recharge-reference .instructions {
          margin: 44px 10px 0;
          border: 0;
          border-radius: 12px;
          padding: 16px 16px 14px;
          background: #414143;
          color: #e8e6e1;
        }
        .recharge-reference .instruction {
          margin: 0 0 16px;
          color: #e8e6e1;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(14px, 3.85vw, 16px);
          font-weight: 400;
          line-height: 1.25;
        }
        .recharge-reference .instruction:last-child {
          margin-bottom: 0;
        }
        .recharge-reference .instruction-number {
          color: inherit;
          font-weight: 400;
        }
        .recharge-reference .instruction strong {
          color: #f2d370;
          font-weight: 700;
        }
        .recharge-reference :is(button, input):focus-visible {
          outline: 2px solid #e3c362;
          outline-offset: 2px;
        }
        .deposit-country-overlay {
          position: fixed;
          z-index: 9999;
          inset: 0;
          display: grid;
          align-items: center;
          justify-items: center;
          padding: 16px 20px;
          background: rgba(1, 4, 11, .76);
          backdrop-filter: blur(2px);
        }
        .deposit-country-dialog {
          display: flex;
          width: min(84vw, 360px);
          height: auto;
          min-height: 0;
          max-height: calc(100dvh - 32px);
          flex: 0 1 auto;
          flex-direction: column;
          overflow: hidden;
          border: 1px solid #28364f;
          border-radius: 10px;
          outline: 0;
          padding: 8px;
          background: #111a2d;
          box-shadow: 0 22px 60px rgba(0, 0, 0, .55);
          color: #f3f5fa;
          transform: rotate(-1deg);
        }
        .deposit-country-dialog-header {
          display: flex;
          min-height: 38px;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 0 2px 7px;
        }
        .deposit-country-dialog-header h2 {
          margin: 0;
          color: #c3cbd8;
          font-size: 14px;
          font-weight: 600;
        }
        .deposit-country-close {
          display: grid;
          width: 30px;
          height: 30px;
          flex: 0 0 auto;
          place-items: center;
          border: 1px solid rgba(141, 157, 183, .16);
          border-radius: 8px;
          background: #1d293d;
          color: #c3cbd8;
          cursor: pointer;
          transition: background-color 140ms ease;
        }
        .deposit-country-close:hover {
          background: #26344b;
        }
        .deposit-country-close svg {
          width: 17px;
          height: 17px;
        }
        .deposit-country-list {
          display: flex;
          min-height: 0;
          max-height: min(70dvh, 420px);
          flex-direction: column;
          gap: 6px;
          overflow-y: auto;
          padding: 0;
          overscroll-behavior-y: contain;
          scrollbar-width: none;
        }
        .deposit-country-list::-webkit-scrollbar {
          display: none;
        }
        .deposit-country-option {
          position: relative;
          display: flex;
          width: 100%;
          height: 50px;
          min-height: 50px;
          flex: 0 0 50px;
          align-items: center;
          gap: 10px;
          border: 1px solid rgba(141, 157, 183, .12);
          border-radius: 8px;
          padding: 0 12px;
          background: #1d293d;
          color: #c3cbd8;
          font-family: inherit;
          font-size: 15px;
          font-weight: 500;
          line-height: 1.2;
          text-align: left;
          cursor: pointer;
          transition: background-color 140ms ease, border-color 140ms ease;
        }
        .deposit-country-option:hover {
          background: #26344b;
        }
        .deposit-country-option.is-selected {
          border-color: #d5c27b;
          background: #b49b52;
          color: #0b1733;
          font-weight: 700;
        }
        .deposit-country-flag {
          display: grid;
          width: 30px;
          height: 30px;
          flex: 0 0 30px;
          place-items: center;
          overflow: hidden;
          border: 1px solid rgba(255, 255, 255, .32);
          border-radius: 50%;
          background: rgba(255, 255, 255, .08);
        }
        .deposit-country-flag img {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .deposit-country-name {
          min-width: 0;
          flex: 1;
          font-size: 15px;
          font-weight: inherit;
        }
        .deposit-country-currency {
          margin-left: auto;
          color: inherit;
          font-size: 13px;
          font-weight: 600;
        }
        .deposit-country-check {
          width: 18px;
          height: 18px;
          flex: 0 0 18px;
          color: inherit;
          stroke-width: 3;
        }
        .deposit-country-empty {
          margin: 0;
          padding: 24px 12px;
          color: #c3cbd8;
          font-size: 14px;
          text-align: center;
        }
        .deposit-country-option:focus-visible,
        .deposit-country-close:focus-visible {
          outline: 2px solid #d5c27b;
          outline-offset: 2px;
        }
        @media (max-width: 380px) {
          .deposit-country-overlay {
            padding-right: 16px;
            padding-left: 16px;
          }
          .deposit-country-dialog {
            width: min(84vw, 360px);
          }
          .deposit-country-list {
            max-height: min(70dvh, 420px);
          }
        }
        @keyframes deposit-button-spin {
          to { transform: rotate(360deg); }
        }
        @media (max-width: 380px) {
          .recharge-reference .recharge-screen {
            padding-bottom: 20px;
          }
          .recharge-reference .preset-grid {
            column-gap: 4%;
            row-gap: 12px;
          }
          .recharge-reference .preset {
            height: 40px;
            font-size: 12px;
          }
          .recharge-reference .amount-heading {
            font-size: 16px;
          }
          .recharge-reference .amount-heading-balance {
            font-size: 13px;
          }
          .recharge-reference .instructions {
            margin-right: 8px;
            margin-left: 8px;
            padding: 14px 13px;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .recharge-reference .continue,
          .recharge-reference .preset {
            transition: none;
          }
        }

        .recharge-reference {
          min-height: 100vh;
          overflow-x: hidden;
          background: #fff;
          color: #242424;
          font-family: Inter, Arial, sans-serif;
        }
        .recharge-reference .recharge-screen {
          width: 100%;
          max-width: 512px;
          min-height: 100vh;
          padding: 48px 0 calc(96px + env(safe-area-inset-bottom, 0px));
          overflow-x: hidden;
          background: #fff;
        }
        .recharge-reference .recharge-screen::before {
          display: none;
        }
        .recharge-reference .recharge-topbar {
          position: fixed;
          z-index: 50;
          top: 0;
          left: 50%;
          width: min(100%, 512px);
          height: 48px;
          justify-content: center;
          transform: translateX(-50%);
          background: #15975a;
          color: #fff;
        }
        .recharge-reference .recharge-back {
          top: 0;
          left: 12px;
          display: flex;
          width: auto;
          height: 100%;
          align-items: center;
          gap: 2px;
          color: #fff;
        }
        .recharge-reference .recharge-back svg {
          width: 21px;
          height: 21px;
          stroke-width: 2;
        }
        .recharge-reference .recharge-back-label {
          color: #fff;
          font-size: 14px;
          font-weight: 400;
        }
        .recharge-reference .recharge-page-title {
          color: #fff;
          font-family: Inter, Arial, sans-serif;
          font-size: 20px;
          font-weight: 500;
        }
        .recharge-reference .balance-card {
          min-height: 124px;
          align-items: flex-start;
          justify-content: center;
          gap: 10px;
          margin: 28px 18px 20px;
          border: 0;
          border-radius: 20px;
          padding: 18px 20px;
          background: #15975a;
          color: #fff;
        }
        .recharge-reference .balance-card .balance-label {
          color: rgba(255, 255, 255, .92);
          font-size: 16px;
          line-height: 1.2;
        }
        .recharge-reference .balance-card .balance-value {
          margin: 0;
          color: #fff;
          font-size: clamp(25px, 6vw, 32px);
          font-weight: 700;
          line-height: 1.1;
        }
        .recharge-reference .amount-panel {
          margin: 0 18px;
          border: 0;
          border-radius: 0;
          padding: 0;
          background: transparent;
          color: #242424;
        }
        .recharge-reference .amount-heading {
          display: none;
        }
        .recharge-reference .amount-input {
          height: 55px;
          margin-top: 0;
          border: 1px solid #9ab99f;
          border-radius: 11px;
          background: #fff;
        }
        .recharge-reference .amount-input input {
          padding: 0 13px;
          color: #343434;
          font-family: Inter, Arial, sans-serif;
          font-size: 22px;
          font-weight: 400;
        }
        .recharge-reference .currency-prefix {
          display: none;
        }
        .recharge-reference .preset-grid {
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px 14px;
          margin-top: 18px;
        }
        .recharge-reference .preset {
          height: 50px;
          border: 1px solid #aaa;
          border-radius: 7px;
          padding: 0 4px;
          background: #fff;
          color: #858585;
          font-family: Inter, Arial, sans-serif;
          font-size: clamp(13px, 3.6vw, 16px);
          font-weight: 400;
          white-space: nowrap;
        }
        .recharge-reference .preset.active {
          border-color: #15975a;
          background: #15975a;
          color: #fff;
          box-shadow: none;
          font-weight: 600;
        }
        .recharge-reference .country-panel {
          margin: 20px 0 0;
          padding: 0;
          background: transparent;
        }
        .recharge-reference .country-select-button {
          min-height: 54px;
          gap: 10px;
          border: 1px solid #15975a;
          border-radius: 8px;
          padding: 7px 12px;
          background: #fff;
          color: #3c3c3c;
        }
        .recharge-reference .country-select-button:hover {
          border-color: #117944;
          background: #f7fbf8;
        }
        .recharge-reference .country-select-icon {
          width: 20px;
          height: 20px;
          color: #15975a;
          stroke-width: 1.9;
        }
        .recharge-reference .country-select-copy {
          flex-direction: row;
          align-items: center;
          gap: 6px;
        }
        .recharge-reference .country-label {
          margin: 0;
          color: #454545;
          font-family: Inter, Arial, sans-serif;
          font-size: 14px;
          font-weight: 400;
          line-height: 1.2;
          white-space: nowrap;
        }
        .recharge-reference .country-selected-value {
          min-width: 0;
          color: #252525;
          font-family: Inter, Arial, sans-serif;
          font-size: 14px;
          font-weight: 600;
        }
        .recharge-reference .country-select-chevron {
          width: 19px;
          height: 19px;
          color: #15975a;
        }
        .recharge-reference .continue {
          height: 58px;
          margin: 10px 0 0;
          border: 0;
          border-radius: 9px;
          background: #15975a;
          color: #fff;
          font-family: Inter, Arial, sans-serif;
          font-size: 19px;
          font-weight: 600;
          box-shadow: none;
        }
        .recharge-reference .continue:hover:not(:disabled) {
          filter: brightness(.96);
        }
        .recharge-reference .continue:disabled {
          opacity: .55;
        }
        .recharge-reference .instructions {
          margin: 34px 0 0;
          padding: 0;
          background: transparent;
          color: #8b8b8b;
        }
        .recharge-reference .instruction {
          margin: 0 0 12px;
          color: #8b8b8b;
          font-family: Inter, Arial, sans-serif;
          font-size: 15px;
          line-height: 1.3;
        }
        .recharge-reference .instruction-number {
          color: inherit;
          font-weight: 400;
        }
        .recharge-reference .instruction strong {
          color: #15975a;
          font-weight: 600;
        }
        .recharge-reference :is(button, input):focus-visible {
          outline: 2px solid #15975a;
          outline-offset: 2px;
        }
        .deposit-country-overlay {
          background: rgba(0, 0, 0, .5);
          backdrop-filter: blur(2px);
        }
        .deposit-country-dialog {
          width: min(90vw, 360px);
          max-height: calc(100dvh - 32px);
          border: 1px solid #dce7df;
          border-radius: 16px;
          padding: 12px;
          background: #fff;
          box-shadow: 0 20px 50px rgba(20, 57, 34, .2);
          color: #252525;
          transform: none;
        }
        .deposit-country-dialog-header {
          min-height: 42px;
          padding: 0 2px 8px;
        }
        .deposit-country-dialog-header h2 {
          color: #252525;
          font-size: 17px;
        }
        .deposit-country-close {
          border-color: #dce7df;
          background: #f5faf6;
          color: #15975a;
        }
        .deposit-country-close:hover {
          background: #eaf5ee;
        }
        .deposit-country-option {
          border-color: #e0e8e2;
          border-radius: 10px;
          background: #fff;
          color: #303030;
        }
        .deposit-country-option:hover {
          background: #f5faf6;
        }
        .deposit-country-option.is-selected {
          border-color: #15975a;
          background: #15975a;
          color: #fff;
        }
        .deposit-country-currency {
          font-size: 13px;
        }
        .deposit-country-empty {
          color: #737373;
        }
        .deposit-country-option:focus-visible,
        .deposit-country-close:focus-visible {
          outline-color: #15975a;
        }
        @media (max-width: 380px) {
          .recharge-reference .balance-card {
            margin-right: 14px;
            margin-left: 14px;
          }
          .recharge-reference .amount-panel {
            margin-right: 14px;
            margin-left: 14px;
          }
          .recharge-reference .preset-grid {
            gap: 14px 8px;
          }
          .recharge-reference .preset {
            height: 46px;
            font-size: 12px;
          }
        }
        .recharge-reference .amount-input input {
          appearance: textfield;
          -moz-appearance: textfield;
          border: 0 !important;
          outline: 0;
        }
        .recharge-reference .amount-input input::-webkit-inner-spin-button,
        .recharge-reference .amount-input input::-webkit-outer-spin-button {
          margin: 0;
          -webkit-appearance: none;
        }
      `}),e.jsxs("div",{className:"recharge-screen",children:[e.jsxs("header",{className:"recharge-topbar",children:[e.jsxs("button",{type:"button",className:"recharge-back",onClick:()=>p("/account"),"aria-label":"Back","data-testid":"button-back-deposit",children:[e.jsx(b,{className:"h-6 w-6","aria-hidden":"true"}),e.jsx("span",{className:"recharge-back-label",children:"Retour"})]}),e.jsx("h1",{className:"recharge-page-title",children:"Paiement"})]}),e.jsxs("section",{className:"balance-card","aria-label":"Solde actuel",children:[e.jsx("span",{className:"balance-label",children:"Solde actuel"}),e.jsxs("strong",{className:"balance-value",children:[Number.parseFloat(i.balance||"0").toLocaleString("en-PH",{minimumFractionDigits:2,maximumFractionDigits:2})," ",m]})]}),e.jsxs("section",{className:"amount-panel","aria-label":"Montant de recharge",children:[e.jsxs("div",{className:"amount-heading",children:[e.jsx("span",{children:"Montant de la recharge"}),e.jsx("span",{className:"amount-heading-balance",children:"Actifs totaux"})]}),e.jsxs("label",{className:"amount-input",children:[e.jsx("span",{className:"currency-prefix",children:m}),e.jsx("input",{type:"number",inputMode:"numeric",value:c,onChange:t=>C(t.target.value?Number(t.target.value):""),placeholder:"Saisir un autre montant","aria-label":"Montant de recharge"})]}),e.jsx("div",{className:"preset-grid",children:gt.map(t=>e.jsxs("button",{className:`preset ${c===t?"active":""}`,type:"button",onClick:()=>C(t),"aria-pressed":c===t,children:[t.toLocaleString("en-PH")," ",m]},t))}),e.jsx("section",{className:"country-panel","aria-label":"Pays du paiement",children:e.jsxs("button",{ref:rt,type:"button",className:"country-select-button",onClick:()=>M(!0),"aria-haspopup":"dialog","aria-expanded":G,"aria-label":`Select payment country${F?`, currently ${F.name}`:""}`,"data-testid":"button-deposit-country",children:[e.jsx(Vt,{"aria-hidden":"true",className:"country-select-icon"}),e.jsxs("span",{className:"country-select-copy",children:[e.jsx("span",{className:"country-label",children:"Pays du paiement :"}),e.jsx("span",{className:"country-selected-value",children:F?`${F.name} · ${F.currency}`:"Select a country"})]}),e.jsx(Kt,{"aria-hidden":"true",className:"country-select-chevron"})]})}),e.jsx("button",{type:"button",className:"continue",onClick:Mt,disabled:!w||be.isPending||z.isPending||fe.isPending,children:be.isPending||z.isPending||fe.isPending?e.jsxs(e.Fragment,{children:[e.jsx(y,{"aria-hidden":"true",className:"continue-loader"})," Chargement…"]}):"Deposit now"}),e.jsxs("section",{className:"instructions","aria-label":"Instructions de recharge",children:[e.jsxs("p",{className:"instruction",children:[e.jsx("span",{className:"instruction-number",children:"1."})," Minimum deposit: ",e.jsxs("strong",{children:[$.toLocaleString("en-PH")," ",m]}),"."]}),e.jsxs("p",{className:"instruction",children:[e.jsx("span",{className:"instruction-number",children:"2."})," Deposits are available 24/7. You can submit a deposit request at any time."]}),e.jsxs("p",{className:"instruction",children:[e.jsx("span",{className:"instruction-number",children:"3."})," Before paying, check the latest recipient account details shown on the platform."]}),e.jsxs("p",{className:"instruction",children:[e.jsx("span",{className:"instruction-number",children:"4."})," After payment, processing usually takes ",e.jsx("strong",{children:"10–30 minutes"}),"."]}),e.jsxs("p",{className:"instruction",children:[e.jsx("span",{className:"instruction-number",children:"5."})," Effectuez vos rechargements et transactions uniquement via l’application officielle de la plateforme."]})]})]})]}),G&&Bt.createPortal(e.jsx("div",{className:"deposit-country-overlay",role:"presentation",onClick:()=>M(!1),children:e.jsxs("section",{ref:W,className:"deposit-country-dialog",role:"dialog","aria-modal":"true","aria-labelledby":"deposit-country-title",tabIndex:-1,onClick:t=>t.stopPropagation(),children:[e.jsxs("header",{className:"deposit-country-dialog-header",children:[e.jsx("h2",{id:"deposit-country-title",children:"Select a country"}),e.jsx("button",{type:"button",className:"deposit-country-close",onClick:()=>M(!1),"aria-label":"Close country selection",children:e.jsx(Yt,{"aria-hidden":"true"})})]}),e.jsx("div",{className:"deposit-country-list","aria-label":"Available countries",children:mt?e.jsx("p",{className:"deposit-country-empty",role:"status",children:"Chargement des pays…"}):T.length?T.slice().sort((t,r)=>t.name.localeCompare(r.name,"fr")).map(t=>{const r=t.code===w;return e.jsxs("button",{type:"button",className:`deposit-country-option${r?" is-selected":""}`,onClick:()=>{Ce(t.code),M(!1)},"aria-pressed":r,"data-testid":`deposit-country-option-${t.code}`,children:[e.jsx("span",{className:"deposit-country-flag","aria-hidden":"true",children:e.jsx("img",{src:`https://flagcdn.com/${t.code.toLowerCase()}.svg`,alt:"",loading:"lazy",decoding:"async"})}),e.jsx("span",{className:"deposit-country-name",children:t.name}),e.jsx("span",{className:"deposit-country-currency",children:t.currency}),r&&e.jsx(_t,{"aria-hidden":"true",className:"deposit-country-check"})]},t.code)}):e.jsx(re,{size:"compact",className:"deposit-country-empty",children:"No active deposit countries."})})]})}),document.body)]}),e.jsx(Gt,{}),e.jsx(Wt,{showGift:!1})]}):d==="select"?e.jsxs("div",{className:"min-h-screen bg-white",children:[e.jsxs("header",{className:"flex items-center justify-between border-b border-gray-100 bg-white px-4 py-4",children:[e.jsxs("button",{className:"flex items-center gap-1 text-gray-800",onClick:()=>o("amount"),children:[e.jsx(b,{className:"h-5 w-5"}),e.jsx("span",{className:"font-semibold text-base",children:"Choisir le pays"})]}),e.jsx(B,{href:"/history",children:e.jsx("button",{className:"rounded-full border border-[#00CC2C] px-3 py-1.5 text-xs font-semibold text-[#00CC2C]",children:"Historique"})})]}),e.jsxs("div",{className:"mx-4 mt-4 flex items-center justify-between rounded-xl border border-orange-100 bg-orange-50 p-4",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-xs text-gray-500",children:"Deposit amount"}),e.jsxs("p",{className:"text-xl font-bold text-[#00CC2C]",children:[Number(c).toLocaleString("en-PH")," PHP"]})]}),e.jsx("button",{onClick:()=>o("amount"),className:"text-xs text-[#00CC2C] underline",children:"Modifier"})]}),e.jsxs("div",{className:"p-4",children:[e.jsxs("div",{className:"rounded-2xl border-2 border-[#00CC2C] bg-green-50 p-4",children:[e.jsx("p",{className:"mb-2 text-sm font-bold text-gray-900",children:"Pays du paiement"}),e.jsxs("select",{value:w,onChange:t=>Ce(t.target.value),className:"w-full appearance-none rounded-xl border border-gray-300 bg-white px-4 py-4 text-sm text-gray-700 outline-none",children:[e.jsx("option",{value:"",children:"Select a country"}),T.map(t=>e.jsxs("option",{value:t.code,children:[t.name," (",t.currency,")"]},t.code))]}),e.jsx("p",{className:"mt-2 text-xs text-gray-500",children:"Only countries enabled by an administrator are shown."})]}),e.jsx("button",{onClick:_e,disabled:!w,className:"mt-5 w-full rounded-xl bg-[#00CC2C] py-3 font-semibold text-white disabled:opacity-50",children:"Recharger maintenant"})]})]}):d==="form"&&h?e.jsxs("div",{className:"min-h-screen bg-white",children:[e.jsx("header",{className:"flex items-center justify-between px-4 py-4 bg-white border-b border-gray-100",children:e.jsxs("button",{className:"flex items-center gap-1 text-gray-800",onClick:()=>o("select"),children:[e.jsx(b,{className:"w-5 h-5"}),e.jsx("span",{className:"font-semibold text-base",children:"Confirmer le paiement"})]})}),e.jsxs("div",{className:"p-4 space-y-4 pb-10",children:[e.jsxs("div",{className:"rounded-xl border border-orange-100 bg-orange-50 p-4 flex items-center gap-3",children:[h.logoUrl?e.jsx("img",{src:h.logoUrl,alt:h.operatorName,className:"w-10 h-10 rounded-lg object-contain"}):e.jsx("div",{className:"w-10 h-10 rounded-lg bg-white flex items-center justify-center border border-orange-100",children:e.jsx(ne,{className:"w-5 h-5 text-[#00CC2C]"})}),e.jsxs("div",{className:"flex-1",children:[e.jsx("p",{className:"text-xs text-gray-500",children:h.paymentLink?"Payment link":"Recipient number"}),h.paymentLink?e.jsxs("a",{href:h.paymentLink,target:"_blank",rel:"noreferrer",className:"mt-1 flex items-center gap-1 text-sm font-bold text-[#00CC2C] underline",children:[e.jsx(O,{className:"h-4 w-4"})," Ouvrir le lien de paiement"]}):e.jsxs("p",{className:"font-bold text-[#00CC2C] text-sm",children:[h.operatorName," — ",h.phone]}),e.jsx("p",{className:"text-xs text-gray-500",children:h.ownerName})]}),e.jsxs("div",{className:"text-right",children:[e.jsx("p",{className:"text-xs text-gray-500",children:"Montant"}),e.jsxs("p",{className:"font-bold text-gray-800",children:[Number(c).toLocaleString("en-PH")," ",m]})]})]}),e.jsxs("div",{children:[e.jsx("p",{className:"text-sm font-semibold text-gray-800 mb-2",children:"Your payment phone number"}),e.jsxs("div",{className:"border border-gray-300 rounded-md flex items-center overflow-hidden bg-white",children:[e.jsx(ne,{className:"w-4 h-4 text-gray-400 ml-4"}),e.jsx("input",{type:"tel",value:oe,onChange:t=>ke(t.target.value),placeholder:"Number you paid from",className:"flex-1 px-3 py-4 text-sm text-gray-700 outline-none bg-transparent"})]})]}),e.jsxs("div",{children:[e.jsxs("p",{className:"text-sm font-semibold text-gray-800 mb-2",children:["Transaction reference / ID ",e.jsx("span",{className:"text-red-500",children:"*"})]}),e.jsx("input",{type:"text",value:ce,onChange:t=>Ee(t.target.value),placeholder:"Transaction reference number",required:!0,className:"w-full border border-gray-300 rounded-md px-4 py-4 text-sm text-gray-700 outline-none bg-white"})]}),e.jsxs("div",{children:[e.jsxs("p",{className:"text-sm font-semibold text-gray-800 mb-2",children:["Payment confirmation message ",e.jsx("span",{className:"text-gray-400 font-normal",children:"(optional)"})]}),e.jsx("textarea",{value:Pe,onChange:t=>Se(t.target.value),placeholder:"Paste the SMS or confirmation message here...",rows:3,className:"w-full border border-gray-300 rounded-md px-4 py-3 text-sm text-gray-700 outline-none bg-white resize-none"})]}),e.jsx("button",{onClick:Rt,disabled:ge.isPending,className:"w-full py-5 rounded-full text-white font-bold text-base shadow-lg disabled:opacity-50",style:{background:g},children:ge.isPending?e.jsxs("span",{className:"flex items-center justify-center gap-2",children:[e.jsx(y,{className:"w-5 h-5 animate-spin"})," Envoi en cours..."]}):e.jsxs("span",{className:"flex items-center justify-center gap-2",children:[e.jsx(Jt,{className:"w-5 h-5"})," Soumettre ma demande"]})})]})]}):d==="westpay"?e.jsxs("div",{className:"min-h-screen bg-white",children:[e.jsx("header",{className:"flex items-center justify-between px-4 py-4 bg-white border-b border-gray-100",children:e.jsxs("button",{className:"flex items-center gap-1 text-gray-800",onClick:()=>o("select"),children:[e.jsx(b,{className:"w-5 h-5"}),e.jsx("span",{className:"font-semibold text-base",children:J})]})}),e.jsxs("div",{className:"p-4 space-y-5 pb-10",children:[e.jsxs("div",{className:"mx-0 rounded-xl p-4 border border-orange-100 bg-orange-50 flex items-center justify-between",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-xs text-gray-500",children:"Deposit amount"}),e.jsxs("p",{className:"text-xl font-bold text-[#00CC2C]",children:[Number(c).toLocaleString("en-PH")," ",m]})]}),e.jsx("button",{onClick:()=>o("amount"),className:"text-xs text-[#00CC2C] underline",children:"Modifier"})]}),e.jsxs("div",{className:"rounded-xl border border-gray-100 bg-gray-50 p-4 space-y-2",children:[e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx(Qt,{className:"w-5 h-5 text-[#00CC2C]"}),e.jsx("p",{className:"font-semibold text-gray-900 text-sm",children:"How does it work?"})]}),e.jsxs("p",{className:"text-xs text-gray-600 leading-relaxed",children:["1. Click ",e.jsxs("strong",{children:["Pay with ",J]})," to open the secure payment page."]}),e.jsx("p",{className:"text-xs text-gray-600 leading-relaxed",children:"2. Enter your mobile wallet number and confirm the USSD payment on your phone."}),e.jsx("p",{className:"text-xs text-gray-600 leading-relaxed",children:"3. After payment, you will return here automatically. Your balance is credited after confirmation."})]}),e.jsx("button",{onClick:()=>z.mutate(),disabled:z.isPending,className:"w-full py-5 rounded-full text-white font-bold text-base shadow-lg disabled:opacity-40 flex items-center justify-center gap-2",style:{background:g},children:z.isPending?e.jsxs(e.Fragment,{children:[e.jsx(y,{className:"w-5 h-5 animate-spin"})," Redirection en cours..."]}):e.jsxs(e.Fragment,{children:[e.jsx(O,{className:"w-5 h-5"})," Payer avec ",J]})}),e.jsxs("p",{className:"text-xs text-center text-gray-400",children:["Secure payment via ",J," — mobile wallet USSD"]})]})]}):d==="ashtech-operator"?e.jsxs("div",{className:"min-h-screen bg-white",children:[e.jsxs("header",{className:"flex items-center justify-between px-4 py-4 bg-white border-b border-gray-100",children:[e.jsxs("button",{className:"flex items-center gap-1 text-gray-800",onClick:()=>o("select"),children:[e.jsx(b,{className:"w-5 h-5"}),e.jsx("span",{className:"font-semibold text-base",children:Fe})]}),e.jsx(B,{href:"/history",children:e.jsx("button",{className:"text-xs text-[#00CC2C] font-semibold px-3 py-1.5 rounded-full border border-[#00CC2C]",children:"Historique"})})]}),e.jsxs("div",{className:"mx-4 mt-4 rounded-xl p-4 border border-orange-100 bg-orange-50 flex items-center justify-between",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-xs text-gray-500",children:"Deposit amount"}),e.jsxs("p",{className:"text-xl font-bold text-[#00CC2C]",children:[Number(c).toLocaleString("en-PH")," ",m]})]}),e.jsx("button",{onClick:()=>o("amount"),className:"text-xs text-[#00CC2C] underline",children:"Modifier"})]}),e.jsxs("div",{className:"p-4 space-y-4 pb-10",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-sm font-semibold text-gray-800 mb-2",children:"Pays"}),Tt?e.jsx(y,{className:"w-6 h-6 animate-spin text-[#00CC2C] mx-auto"}):Ge?e.jsxs("div",{className:"rounded-xl border border-red-200 bg-red-50 p-4 text-center text-sm text-red-700",children:[e.jsx("p",{children:"Could not load AshtechPay countries and operators."}),e.jsx("button",{type:"button",onClick:()=>{zt()},className:"mt-2 font-semibold underline",children:"Try again"})]}):Z.length===0?e.jsx(re,{size:"compact",className:"text-sm text-gray-400 text-center py-5",children:"Aucun pays AshtechPay actif n’est disponible."}):e.jsx("select",{value:Ke,onChange:t=>{pt(t.target.value),Oe("")},className:"w-full border border-gray-300 rounded-md px-4 py-4 text-sm text-gray-700 outline-none bg-white appearance-none",children:Z.map(t=>e.jsxs("option",{value:t.code,children:[t.name," (",t.currency,")"]},t.code))})]}),e.jsxs("div",{children:[e.jsx("p",{className:"text-sm font-semibold text-gray-800 mb-2",children:"Mobile wallet number"}),e.jsxs("div",{className:"border border-gray-300 rounded-md flex items-center overflow-hidden bg-white",children:[e.jsx(ne,{className:"w-4 h-4 text-gray-400 ml-4 flex-shrink-0"}),e.jsx("input",{type:"tel",inputMode:"numeric",value:_,onChange:t=>ht(t.target.value),placeholder:"Your mobile wallet number",className:"flex-1 px-3 py-4 text-sm text-gray-700 outline-none bg-transparent"})]})]}),e.jsxs("div",{children:[e.jsx("p",{className:"text-sm font-semibold text-gray-800 mb-2",children:"Mobile wallet operator"}),Ge?null:Ye.length===0?e.jsx(re,{size:"compact",className:"text-sm text-gray-400 text-center py-5",children:"No operator is available for this country."}):e.jsx("div",{className:"space-y-2",children:Ye.map((t,r)=>{const a=typeof t=="string"?t:t.name||t.code||`Operator ${r+1}`;return e.jsxs("button",{onClick:()=>Oe(a),className:`w-full flex items-center justify-between px-4 py-4 rounded-xl border-2 ${D===a?"border-[#00CC2C] bg-green-50":"border-gray-200 bg-white"}`,children:[e.jsx("span",{className:"font-semibold text-gray-900 text-sm",children:a}),D===a&&e.jsx(je,{className:"w-5 h-5 text-[#00CC2C]"})]},`${a}-${r}`)})})]}),e.jsx("button",{onClick:()=>I.mutate(void 0),disabled:!D||!_.trim()||I.isPending,className:"w-full py-5 rounded-full text-white font-bold text-base shadow-lg disabled:opacity-40",style:{background:g},children:I.isPending?e.jsxs("span",{className:"flex items-center justify-center gap-2",children:[e.jsx(y,{className:"w-5 h-5 animate-spin"})," Initiation en cours..."]}):"Initier le paiement"})]})]}):d==="ashtech-otp"?e.jsxs("div",{className:"min-h-screen bg-white",children:[e.jsx("header",{className:"flex items-center gap-2 px-4 py-4 bg-white border-b border-gray-100",children:e.jsxs("button",{onClick:()=>o("ashtech-operator"),className:"flex items-center gap-1 text-gray-800",children:[e.jsx(b,{className:"w-5 h-5"}),e.jsx("span",{className:"font-semibold text-base",children:"Code OTP"})]})}),e.jsxs("div",{className:"p-4 space-y-5 pb-10",children:[e.jsxs("div",{className:"rounded-2xl border-2 border-orange-200 bg-orange-50 p-4",children:[e.jsx("p",{className:"font-bold text-gray-900 text-sm mb-2",children:"Dial code"}),me&&e.jsx("p",{className:"bg-white rounded-xl border border-orange-200 px-4 py-3 text-center font-mono font-black text-2xl text-[#00CC2C] tracking-widest",children:me}),e.jsx("p",{className:"text-sm text-gray-600 mt-3",children:me?"Dial this code on your phone to receive an OTP, then enter it below.":"An OTP was sent to your phone. Enter it below."})]}),e.jsx("input",{type:"text",inputMode:"numeric",value:xe,onChange:t=>Me(t.target.value),maxLength:8,placeholder:"OTP received by SMS",className:"w-full border-2 border-gray-200 rounded-xl px-4 py-4 text-center text-2xl tracking-widest font-black text-gray-800 outline-none bg-white focus:border-[#00CC2C]"}),e.jsx("button",{onClick:()=>I.mutate(xe),disabled:!xe.trim()||I.isPending,className:"w-full py-5 rounded-full text-white font-bold text-base shadow-lg disabled:opacity-40",style:{background:g},children:I.isPending?e.jsxs("span",{className:"flex items-center justify-center gap-2",children:[e.jsx(y,{className:"w-5 h-5 animate-spin"})," Checking..."]}):"Confirm OTP"})]})]}):d==="ashtech-redirect"?e.jsxs("div",{className:"min-h-screen bg-white flex flex-col",children:[e.jsx("header",{className:"flex items-center gap-2 px-4 py-4 bg-white border-b border-gray-100",children:e.jsxs("button",{onClick:()=>o("ashtech-operator"),className:"flex items-center gap-1 text-gray-800",children:[e.jsx(b,{className:"w-5 h-5"}),e.jsx("span",{className:"font-semibold text-base",children:"Finaliser le paiement"})]})}),e.jsxs("div",{className:"flex-1 flex flex-col items-center justify-center p-6 text-center space-y-6",children:[e.jsx("div",{className:"w-20 h-20 rounded-full bg-orange-100 flex items-center justify-center",children:e.jsx(O,{className:"w-10 h-10 text-[#00CC2C]"})}),e.jsxs("div",{children:[e.jsx("p",{className:"font-bold text-gray-900 text-xl mb-2",children:"Finish with Wave"}),e.jsxs("p",{className:"text-sm text-gray-500",children:["Open the Wave page to confirm your deposit of ",e.jsxs("strong",{children:[Number(c).toLocaleString("en-PH")," ",m]}),"."]})]}),e.jsxs("a",{href:ut,target:"_blank",rel:"noopener noreferrer",onClick:()=>{q(!0),o("ashtech-waiting")},className:"w-full py-5 rounded-full text-white font-bold text-base shadow-lg flex items-center justify-center gap-2",style:{background:g},children:[e.jsx(O,{className:"w-5 h-5"})," Ouvrir Wave"]})]})]}):d==="ashtech-waiting"?e.jsxs("div",{className:"min-h-screen bg-white flex flex-col",children:[e.jsx("header",{className:"flex items-center gap-2 px-4 py-4 bg-white border-b border-gray-100",children:e.jsx("span",{className:"font-semibold text-base text-gray-800",children:"Paiement en cours"})}),e.jsxs("div",{className:"flex-1 flex flex-col items-center justify-center p-6 text-center space-y-6",children:[e.jsx("div",{className:"w-20 h-20 rounded-full bg-orange-100 flex items-center justify-center",children:e.jsx(ae,{className:"w-10 h-10 text-[#00CC2C] animate-spin",style:{animationDuration:"2s"}})}),e.jsxs("div",{children:[e.jsx("p",{className:"font-bold text-gray-900 text-xl",children:"Waiting for confirmation"}),e.jsx("p",{className:"text-sm text-gray-500 mt-2",children:"Approve the payment on your phone. This page updates automatically."})]}),e.jsxs("div",{className:"flex gap-3 w-full",children:[e.jsx(B,{href:"/history",className:"flex-1",children:e.jsx("button",{className:"w-full py-3 rounded-full border border-[#00CC2C] text-[#00CC2C] font-semibold text-sm",children:"Voir l'historique"})}),e.jsx("button",{onClick:()=>{o("amount"),C(""),Q(null),q(!1),V("")},className:"flex-1 py-3 rounded-full bg-gray-100 text-gray-600 font-semibold text-sm",children:"Nouvelle recharge"})]})]})]}):d==="sv-operator"?e.jsxs("div",{className:"min-h-screen bg-white",children:[e.jsxs("header",{className:"flex items-center justify-between px-4 py-4 bg-white border-b border-gray-100",children:[e.jsxs("button",{className:"flex items-center gap-1 text-gray-800",onClick:()=>o("amount"),children:[e.jsx(b,{className:"w-5 h-5"}),e.jsx("span",{className:"font-semibold text-base",children:"Top up"})]}),e.jsx(B,{href:"/history",children:e.jsx("button",{className:"text-xs text-[#00CC2C] font-semibold px-3 py-1.5 rounded-full border border-[#00CC2C]",children:"Historique"})})]}),e.jsxs("div",{className:"mx-4 mt-4 rounded-xl p-4 border border-orange-100 bg-orange-50 flex items-center justify-between",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-xs text-gray-500",children:"Deposit amount"}),e.jsxs("p",{className:"text-xl font-bold text-[#00CC2C]",children:[Number(c).toLocaleString("en-PH")," ",m]})]}),e.jsx("button",{onClick:()=>o("amount"),className:"text-xs text-[#00CC2C] underline",children:"Modifier"})]}),e.jsxs("div",{className:"p-4 space-y-4 pb-10",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-sm font-semibold text-gray-800 mb-2",children:"Pays"}),e.jsx("select",{value:E,onChange:t=>{nt(t.target.value),A(null)},className:"w-full border border-gray-300 rounded-md px-4 py-4 text-sm text-gray-700 outline-none bg-white appearance-none",children:T.map(t=>e.jsx("option",{value:t.code,children:t.name},t.code))})]}),e.jsxs("div",{children:[e.jsx("p",{className:"text-sm font-semibold text-gray-800 mb-2",children:"Mobile wallet number"}),e.jsxs("div",{className:"border border-gray-300 rounded-md flex items-center overflow-hidden bg-white",children:[e.jsx(ne,{className:"w-4 h-4 text-gray-400 ml-4 flex-shrink-0"}),e.jsx("input",{type:"tel",inputMode:"numeric",value:le,onChange:t=>at(t.target.value),placeholder:"Number to send the request to",className:"flex-1 px-3 py-4 text-sm text-gray-700 outline-none bg-transparent"})]})]}),e.jsxs("div",{children:[e.jsx("p",{className:"text-sm font-semibold text-gray-800 mb-2",children:"Mobile wallet operator"}),St?e.jsx("div",{className:"flex items-center justify-center py-8",children:e.jsx(y,{className:"w-6 h-6 animate-spin text-[#00CC2C]"})}):Be.length===0?e.jsx("div",{className:"text-center py-8 text-gray-400",children:e.jsx(re,{size:"compact",className:"text-sm",children:"No operator is available for this country."})}):e.jsx("div",{className:"space-y-2",children:Be.map(t=>{const r=At(t.name);return e.jsxs("button",{onClick:()=>A(t),className:`w-full flex items-center justify-between px-4 py-4 rounded-xl border-2 transition-all ${v?.id===t.id?"border-[#00CC2C] bg-green-50":"border-gray-200 bg-white hover:border-green-200"}`,children:[e.jsxs("div",{className:"flex items-center gap-3",children:[r?e.jsx("img",{src:r,alt:t.name,className:"w-10 h-10 rounded-full object-cover border border-gray-100"}):e.jsx("div",{className:`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${v?.id===t.id?"bg-[#00CC2C] text-white":"bg-gray-100 text-gray-600"}`,children:t.name.charAt(0)}),e.jsxs("div",{className:"text-left",children:[e.jsx("p",{className:"font-semibold text-gray-900 text-sm",children:t.name}),t.requiresOtp&&e.jsx("p",{className:"text-xs text-[#00CC2C]",children:"Code OTP requis"})]})]}),v?.id===t.id&&e.jsx(je,{className:"w-5 h-5 text-[#00CC2C]"})]},t.id)})})]}),e.jsx("button",{onClick:()=>ye.mutate(),disabled:!v||ye.isPending,className:"w-full py-5 rounded-full text-white font-bold text-base shadow-lg disabled:opacity-40",style:{background:g},children:ye.isPending?e.jsxs("span",{className:"flex items-center justify-center gap-2",children:[e.jsx(y,{className:"w-5 h-5 animate-spin"})," Initiation en cours..."]}):e.jsxs("span",{className:"flex items-center justify-center gap-2",children:[e.jsx("img",{src:"/topup-icon.png",className:"w-6 h-6 object-contain",alt:"topup"})," Initier le paiement"]})})]})]}):d==="sv-otp"?e.jsxs("div",{className:"min-h-screen bg-white",children:[e.jsx("header",{className:"flex items-center gap-2 px-4 py-4 bg-white border-b border-gray-100",children:e.jsxs("button",{onClick:()=>o("sv-operator"),className:"flex items-center gap-1 text-gray-800",children:[e.jsx(b,{className:"w-5 h-5"}),e.jsx("span",{className:"font-semibold text-base",children:"Code OTP"})]})}),e.jsxs("div",{className:"p-4 space-y-5 pb-10",children:[e.jsxs("div",{className:"rounded-2xl border-2 border-orange-200 bg-orange-50 p-4",children:[e.jsxs("div",{className:"flex items-center gap-2 mb-3",children:[e.jsx("div",{className:"w-7 h-7 rounded-full bg-[#00CC2C] flex items-center justify-center flex-shrink-0",children:e.jsx("span",{className:"text-white font-bold text-xs",children:"1"})}),e.jsx("p",{className:"font-bold text-gray-900 text-sm",children:"Dial this code on your phone"})]}),Te?e.jsxs("div",{className:"bg-white rounded-xl border border-orange-200 px-4 py-3 text-center",children:[e.jsx("p",{className:"font-mono font-black text-2xl text-[#00CC2C] tracking-widest",children:Te}),e.jsx("p",{className:"text-xs text-gray-400 mt-1",children:"Dial this USSD code on your phone"})]}):e.jsxs("p",{className:"text-sm text-gray-600",children:["Dial your operator's USSD code (for example, ",e.jsx("span",{className:"font-mono font-bold text-[#00CC2C]",children:"*144#"}),") on your phone to receive an OTP by SMS."]})]}),e.jsxs("div",{className:"rounded-2xl border-2 border-orange-100 bg-orange-50 p-4",children:[e.jsxs("div",{className:"flex items-center gap-2 mb-3",children:[e.jsx("div",{className:"w-7 h-7 rounded-full bg-[#00CC2C] flex items-center justify-center flex-shrink-0",children:e.jsx("span",{className:"text-white font-bold text-xs",children:"2"})}),e.jsx("p",{className:"font-bold text-gray-900 text-sm",children:"Enter the OTP received by SMS"})]}),e.jsxs("p",{className:"text-xs text-gray-500 mb-3",children:["After dialing the code, you will receive an SMS with an OTP. Enter it below to confirm your payment of ",e.jsxs("strong",{children:[Number(c).toLocaleString("en-PH")," ",m]}),"."]}),e.jsx("input",{type:"text",inputMode:"numeric",value:he,onChange:t=>ue(t.target.value),placeholder:"OTP received by SMS",className:"w-full border-2 border-gray-200 rounded-xl px-4 py-4 text-center text-2xl tracking-widest font-black text-gray-800 outline-none bg-white focus:border-[#00CC2C]",maxLength:8})]}),e.jsx("button",{onClick:()=>ve.mutate(),disabled:!he.trim()||ve.isPending,className:"w-full py-5 rounded-full text-white font-bold text-base shadow-lg disabled:opacity-40",style:{background:g},children:ve.isPending?e.jsxs("span",{className:"flex items-center justify-center gap-2",children:[e.jsx(y,{className:"w-5 h-5 animate-spin"})," Checking..."]}):"Valider le code OTP"})]})]}):d==="sv-redirect"?e.jsxs("div",{className:"min-h-screen bg-white flex flex-col",children:[e.jsx("header",{className:"flex items-center gap-2 px-4 py-4 bg-white border-b border-gray-100",children:e.jsxs("button",{onClick:()=>o("sv-operator"),className:"flex items-center gap-1 text-gray-800",children:[e.jsx(b,{className:"w-5 h-5"}),e.jsx("span",{className:"font-semibold text-base",children:"Finaliser le paiement"})]})}),e.jsxs("div",{className:"flex-1 flex flex-col items-center justify-center p-6 text-center space-y-6",children:[e.jsx("div",{className:"w-20 h-20 rounded-full bg-orange-100 flex items-center justify-center",children:e.jsx(O,{className:"w-10 h-10 text-[#00CC2C]"})}),e.jsxs("div",{children:[e.jsx("p",{className:"font-bold text-gray-900 text-xl mb-2",children:"Finish in the app"}),e.jsxs("p",{className:"text-sm text-gray-500",children:["Tap the button below to open your operator's payment page and confirm your deposit of ",e.jsxs("strong",{children:[Number(c).toLocaleString("en-PH")," ",m]}),"."]})]}),e.jsxs("a",{href:ct,target:"_blank",rel:"noopener noreferrer",className:"w-full py-5 rounded-full text-white font-bold text-base shadow-lg flex items-center justify-center gap-2",style:{background:g},onClick:()=>{j(!0),o("sv-waiting")},children:[e.jsx(O,{className:"w-5 h-5"})," Ouvrir la page de paiement"]})]})]}):d==="sv-waiting"?e.jsxs("div",{className:"min-h-screen bg-white flex flex-col",children:[e.jsx("header",{className:"flex items-center gap-2 px-4 py-4 bg-white border-b border-gray-100",children:e.jsx("span",{className:"font-semibold text-base text-gray-800",children:"Paiement en cours"})}),e.jsx("div",{className:"flex-1 flex flex-col items-center justify-center p-6 text-center space-y-6",children:ze==="approved"?e.jsxs(e.Fragment,{children:[e.jsx("div",{className:"w-20 h-20 rounded-full bg-green-100 flex items-center justify-center",children:e.jsx(je,{className:"w-10 h-10 text-green-500"})}),e.jsxs("div",{children:[e.jsx("p",{className:"font-bold text-gray-900 text-xl",children:"Payment confirmed"}),e.jsxs("p",{className:"text-sm text-gray-500 mt-1",children:["Your balance was credited with ",e.jsxs("strong",{children:[Number(c).toLocaleString("en-PH")," ",m]})]})]})]}):ze==="rejected"?e.jsxs(e.Fragment,{children:[e.jsx("div",{className:"w-20 h-20 rounded-full bg-red-100 flex items-center justify-center",children:e.jsx(ae,{className:"w-10 h-10 text-red-400"})}),e.jsxs("div",{children:[e.jsx("p",{className:"font-bold text-gray-900 text-xl",children:"Payment failed"}),e.jsx("p",{className:"text-sm text-gray-500 mt-1",children:"The payment was declined or cancelled."})]}),e.jsxs("div",{className:"flex gap-3 w-full",children:[de&&e.jsxs("button",{onClick:()=>we.mutate(),disabled:we.isPending,className:"flex-1 py-3 rounded-full text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50",style:{background:g},children:[we.isPending?e.jsx(y,{className:"w-4 h-4 animate-spin"}):e.jsx(ae,{className:"w-4 h-4"}),"Try again"]}),e.jsx("button",{onClick:()=>{o("amount"),C(""),A(null),K(null),Y(""),j(!1),U("")},className:"flex-1 py-3 rounded-full bg-gray-100 text-gray-600 font-semibold text-sm",children:"Nouvelle recharge"})]})]}):e.jsxs(e.Fragment,{children:[e.jsx("div",{className:"w-20 h-20 rounded-full bg-orange-100 flex items-center justify-center",children:e.jsx(ae,{className:"w-10 h-10 text-[#00CC2C] animate-spin",style:{animationDuration:"2s"}})}),e.jsxs("div",{children:[e.jsx("p",{className:"font-bold text-gray-900 text-xl",children:"En attente de confirmation"}),e.jsxs("p",{className:"text-sm text-gray-500 mt-2",children:["A payment request for ",e.jsxs("strong",{children:[Number(c).toLocaleString("en-PH")," ",m]})," was sent to your phone.",e.jsx("br",{}),"Approve it on your phone. This page updates automatically."]})]}),e.jsxs("div",{className:"flex gap-3 w-full",children:[e.jsx(B,{href:"/history",className:"flex-1",children:e.jsx("button",{className:"w-full py-3 rounded-full border border-[#00CC2C] text-[#00CC2C] font-semibold text-sm",children:"Voir l'historique"})}),e.jsx("button",{onClick:()=>{o("amount"),C(""),A(null),K(null),Y(""),j(!1),U("")},className:"flex-1 py-3 rounded-full bg-gray-100 text-gray-600 font-semibold text-sm",children:"Nouvelle recharge"})]})]})})]}):null:null}export{Nr as default};
