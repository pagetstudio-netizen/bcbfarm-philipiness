import{a as qr,b as Fr,E as Dr,u as $r,r as n,c as D,j as e,T as Gr,U as Vr,V as Br,L as $,q as v}from"./index-D0WpUkqR.js";import{u as N}from"./useMutation-Bf3iSDPf.js";import{P as Wr,a as Je}from"./phone-D2A0H9OW.js";import{E as ee}from"./empty-state-de_Cg4Gc.js";import{C as x}from"./chevron-left-BGHbI0DQ.js";import{c as je}from"./createLucideIcon-C_9DXfNY.js";import{C as Kr}from"./chevron-down-B_9P_9Cl.js";import{L as g}from"./loader-circle-66ZLo6Tt.js";import{X as _r}from"./x-Ceth89Bm.js";import{C as Hr}from"./check-K1IncDoH.js";import{P as re,Z as Qr}from"./zap-CVV6pNMU.js";import{E}from"./external-link-DtFPdU_q.js";import{R as te}from"./refresh-cw-D7mWbWwm.js";const ve=je("CircleCheckBig",[["path",{d:"M21.801 10A10 10 0 1 1 17 3.335",key:"yps3ct"}],["path",{d:"m9 11 3 3L22 4",key:"1pflzl"}]]);const Yr=je("Earth",[["path",{d:"M21.54 15H17a2 2 0 0 0-2 2v4.54",key:"1djwo0"}],["path",{d:"M7 3.34V5a3 3 0 0 0 3 3a2 2 0 0 1 2 2c0 1.1.9 2 2 2a2 2 0 0 0 2-2c0-1.1.9-2 2-2h3.17",key:"1tzkfa"}],["path",{d:"M11 21.95V18a2 2 0 0 0-2-2a2 2 0 0 1-2-2v-1a2 2 0 0 0-2-2H2.05",key:"14pb5j"}],["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}]]);const Jr=je("Upload",[["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",key:"ih7n3h"}],["polyline",{points:"17 8 12 3 7 8",key:"t8dd8p"}],["line",{x1:"12",x2:"12",y1:"3",y2:"15",key:"widbto"}]]),Xe="#367C2B",Xr="#25591C",m=`linear-gradient(112deg, ${Xe} 0%, ${Xr} 100%)`;function jt(){const{user:p,refreshUser:ne}=qr(),{toast:i}=Fr(),M=Dr(),[,ae]=$r(),[c,s]=n.useState("amount"),[l,Ze]=n.useState(null),[Zr,et]=n.useState(null),[o,j]=n.useState(""),[f,Ne]=n.useState(""),[G,I]=n.useState(!1),[se,er]=n.useState(!1),rr=n.useRef(null),V=n.useRef(null),[ie,Ce]=n.useState(p?.phone||""),[ke,Se]=n.useState(""),[oe,Pe]=n.useState(""),[k,tr]=n.useState(p?.country||""),[ce,nr]=n.useState(""),[b,L]=n.useState(null),[O,B]=n.useState(null),[le,W]=n.useState(""),[ar,de]=n.useState(""),[pe,ue]=n.useState(""),[ze,sr]=n.useState(""),[rt,ir]=n.useState(""),[or,cr]=n.useState(""),[Ee,T]=n.useState(""),[Me,y]=n.useState(!1),[lr,dr]=n.useState(p?.country||""),[K,pr]=n.useState(""),[A,Ie]=n.useState(""),[R,_]=n.useState(null),[he,Le]=n.useState(""),[me,Oe]=n.useState(""),[tt,Te]=n.useState(""),[ur,hr]=n.useState(""),[nt,H]=n.useState(""),[Ae,U]=n.useState(!1),d=f;n.useEffect(()=>{if(!se)return;const r=window.setTimeout(()=>{ae(`/robotpay?amount=${encodeURIComponent(Number(o))}&country=${encodeURIComponent(f)}`)},850);return()=>window.clearTimeout(r)},[se,o,f,ae]);const{data:Re=[],isLoading:mr}=D({queryKey:["/api/countries"]}),h=Re.find(r=>r.code===d&&r.isActive)?.currency||"FCFA",{data:u}=D({queryKey:["/api/settings"]}),q=parseInt(u?.minDeposit||"4000"),xr=Array.from(new Set([q,3500,7e3,15e3,3e4,5e4,1e5,2e5,5e5])).filter(r=>Number.isFinite(r)&&r>=q).sort((r,t)=>r-t);u?.sendavapayEnabled,u?.sendavapayChannelName;const gr=u?.westpayEnabled==="true",Q=u?.westpayChannelName||"WestPay",Ue=u?.westpayCountries||"",fr=gr&&(!Ue||Ue.split(",").map(r=>r.trim()).includes(d)),br=(u?.ppayprosPayinCountries??"BJ").split(",").map(r=>r.trim().toUpperCase()),qe=Wr.includes(d.toUpperCase())&&br.includes(d.toUpperCase())&&u?.ppayprosPayinEnabled==="true"&&(d.toUpperCase()!=="CI"||u?.ppayprosPayinCiConfirmed==="true"),yr=u?.inpayEnabled==="true",wr=u?.inpayChannelName||"InPay",vr=u?.inpayCountries||"",Fe=yr&&vr.split(",").map(r=>r.trim().toUpperCase()).includes(d.toUpperCase()),jr=u?.ashtechEnabled==="true",De=u?.ashtechChannelName||"AshtechPay",Y=u?.ashtechCountries||"",Nr=!Y||Y.split(",").map(r=>r.trim().toUpperCase()).includes(d.toUpperCase()),Cr=jr&&Nr,S=Re.filter(r=>r.isActive),F=S.find(r=>r.code===f),$e=Y?Y.split(",").map(r=>r.trim().toUpperCase()).filter(Boolean):null;n.useEffect(()=>{if(!G)return;const r=document.activeElement instanceof HTMLElement?document.activeElement:null,t=document.body,a=document.documentElement,w=t.style.overflow,X=a.style.overflow,Ar=t.style.overscrollBehavior,Rr=a.style.overscrollBehavior,Ur=window.requestAnimationFrame(()=>V.current?.focus());t.style.overflow="hidden",a.style.overflow="hidden",t.style.overscrollBehavior="none",a.style.overscrollBehavior="none";const He=C=>{if(C.key==="Escape"){C.preventDefault(),I(!1);return}if(C.key!=="Tab")return;const Z=Array.from(V.current?.querySelectorAll("button:not([disabled])")||[]);if(!Z.length)return;const Qe=Z[0],Ye=Z[Z.length-1];C.shiftKey&&(document.activeElement===Qe||document.activeElement===V.current)?(C.preventDefault(),Ye.focus()):!C.shiftKey&&document.activeElement===Ye&&(C.preventDefault(),Qe.focus())};return document.addEventListener("keydown",He),()=>{window.cancelAnimationFrame(Ur),document.removeEventListener("keydown",He),t.style.overflow=w,a.style.overflow=X,t.style.overscrollBehavior=Ar,a.style.overscrollBehavior=Rr,r?.focus()}},[G]);const{data:st=[],isLoading:it}=D({queryKey:["/api/payment-numbers",d],queryFn:async()=>{const r=await fetch(`/api/payment-numbers?country=${d}`,{credentials:"include"});if(!r.ok)throw new Error("Erreur");return r.json()},enabled:!!d}),{data:kr,isLoading:Sr}=D({queryKey:["/api/sendavapay/operators",k],queryFn:async()=>{const r=await fetch(`/api/sendavapay/operators/${k}`,{credentials:"include"});if(!r.ok)throw new Error("Erreur");return r.json()},enabled:c==="sv-operator"&&!!k}),Ge=(kr?.data||[]).filter(r=>r.status==="online"),{data:Pr=[],isLoading:zr,isError:Ve,refetch:Er}=D({queryKey:["/api/ashtechpay/countries"],queryFn:async()=>{const r=await fetch("/api/ashtechpay/countries",{credentials:"include"});if(!r.ok)throw new Error("Impossible de charger les opérateurs");return r.json()},enabled:c==="ashtech-operator"&&Cr}),J=Pr.filter(r=>S.some(t=>t.code.toUpperCase()===r.code.toUpperCase())&&(!$e||$e.includes(r.code.toUpperCase()))),Be=J.find(r=>r.code.trim().toUpperCase()===lr.trim().toUpperCase())||J[0],We=Be?.code||"",Ke=Be?.operators||[];n.useEffect(()=>{if(c!=="sv-waiting"||!O||!Me)return;const r=setInterval(async()=>{try{const a=await(await fetch(`/api/deposits/${O}/sendavapay-status`,{credentials:"include"})).json();T(a.status),a.status==="approved"?(clearInterval(r),y(!1),i({title:"Paiement confirmé !",description:"Votre solde a été crédité."}),ne(),M.invalidateQueries({queryKey:["/api/deposits/history"]}),s("amount"),j(""),L(null),B(null),W(""),de(""),ue(""),T("")):a.status==="rejected"&&(clearInterval(r),y(!1),i({title:"Paiement échoué",description:"Le paiement a été refusé ou annulé.",variant:"destructive"}),s("sv-operator"))}catch{}},5e3);return()=>clearInterval(r)},[c,O,Me]),n.useEffect(()=>{if(c!=="ashtech-waiting"||!R||!Ae)return;const r=setInterval(async()=>{try{const a=await(await fetch(`/api/deposits/${R}/ashtechpay-status`,{credentials:"include"})).json();H(a.status),a.status==="approved"?(clearInterval(r),U(!1),i({title:"Paiement confirmé !",description:"Votre solde a été crédité."}),ne(),M.invalidateQueries({queryKey:["/api/deposits/history"]}),s("amount"),j(""),_(null),H("")):a.status==="rejected"&&(clearInterval(r),U(!1),i({title:"Paiement échoué",description:"Le paiement a été refusé ou annulé.",variant:"destructive"}),s("ashtech-operator"))}catch{}},5e3);return()=>clearInterval(r)},[c,R,Ae]);const xe=N({mutationFn:async()=>{if(!l)throw new Error("Aucun numéro sélectionné");const r=await v("POST","/api/deposits",{amount:Number(o),accountName:p?.fullName||"",accountNumber:ie,paymentMethod:l.operatorName,country:d,paymentNumberId:l.id,channelName:l.paymentLink?`${l.operatorName} - Lien de paiement`:`${l.operatorName} - ${l.phone}`,paymentMessage:ke||null,reference:oe||null});if(!r.ok){const t=await r.json();throw new Error(t.message||"Erreur")}return r.json()},onSuccess:r=>{i(r.telegramNotificationSent===!1?{title:"Dépôt enregistré",description:"La notification à l’administration n’a pas abouti. Ne relancez pas le paiement ; contactez l’administration avec votre référence.",variant:"destructive"}:{title:"Demande envoyée !",description:"Votre dépôt est en attente de validation"}),M.invalidateQueries({queryKey:["/api/deposits/history"]}),ne(),s("amount"),Ze(null),j(""),Ce(p?.phone||""),Se(""),Pe("")},onError:r=>i({title:"Erreur",description:r.message,variant:"destructive"})}),[ot,Mr]=n.useState(null),[ct,Ir]=n.useState("");n.useEffect(()=>{const r=new URLSearchParams(window.location.search),t=r.get("wp_status"),a=r.get("wp_depositId");t&&(Ir(t),a&&Mr(parseInt(a)),window.history.replaceState({},"","/deposit"),t==="success"&&(i({title:"Paiement en cours de confirmation",description:"Votre dépôt sera crédité dès confirmation WestPay."}),M.invalidateQueries({queryKey:["/api/deposits/history"]})))},[]),n.useEffect(()=>{new URLSearchParams(window.location.search).get("ppaypros_status")==="returned"&&(window.history.replaceState({},"","/deposit"),i({title:"Retour du paiement reçu",description:"Le solde sera crédité uniquement après confirmation du paiement."}),M.invalidateQueries({queryKey:["/api/deposits/history"]}))},[]);const P=N({mutationFn:async()=>{const r=await v("POST","/api/deposits",{amount:Number(o),accountName:p?.fullName||"",accountNumber:p?.phone||"",paymentMethod:"WestPay",country:d,useWestpay:!0});if(!r.ok){const t=await r.json();throw new Error(t.message||"Erreur WestPay")}return r.json()},onSuccess:r=>{r.westpayUrl&&(window.location.href=r.westpayUrl)},onError:r=>i({title:"Erreur WestPay",description:r.message,variant:"destructive"})}),ge=N({mutationFn:async()=>{const r=d.trim().toUpperCase();if(p?.country?.trim().toUpperCase()!==r)throw new Error("Le pays choisi doit correspondre au pays enregistré sur votre compte.");const t=Je(p?.phone,r);if(!t){const w={BJ:"Le numéro béninois enregistré sur votre compte est invalide. Les 8 chiffres locaux sont complétés avec 01.",TG:"Le numéro togolais enregistré sur votre compte doit contenir 8 chiffres.",CI:"Le numéro ivoirien enregistré sur votre compte doit commencer par 0 et contenir 10 chiffres.",CM:"Le numéro camerounais enregistré sur votre compte doit contenir 9 ou 10 chiffres.",BF:"Le numéro burkinabè enregistré sur votre compte est invalide."};throw new Error(w[r]||"Le numéro enregistré sur votre compte est invalide.")}const a=await v("POST","/api/deposits",{amount:Number(o),accountName:p?.fullName||"",accountNumber:t,paymentMethod:"PPayPros",country:d,usePpaypros:!0});if(!a.ok){const w=await a.json(),X=String(w.message||"");throw new Error(/ppaypros/i.test(X)?"Impossible de préparer le paiement. Réessayez ou contactez le service client.":X||"Impossible de préparer le paiement.")}return a.json()},onSuccess:r=>{r.ppayprosUrl?window.location.assign(r.ppayprosUrl):i({title:"Lien de paiement indisponible",description:"Impossible de récupérer le lien de paiement. Réessayez ou contactez le service client.",variant:"destructive"})},onError:r=>{const t=/signature verification failed/i.test(String(r.message||"")),a=/ppaypros/i.test(String(r.message||""));i({title:t?"Paiement refusé":"Erreur de paiement",description:t?"Une erreur de configuration a empêché le paiement. Réessayez plus tard ou contactez le service client.":a?"Impossible de préparer le paiement. Réessayez ou contactez le service client.":r.message,variant:"destructive"})}}),fe=N({mutationFn:async()=>{const r=await v("POST","/api/deposits",{amount:Number(o),accountName:p?.fullName||"",accountNumber:p?.phone||"",paymentMethod:"InPay",country:d,useInpay:!0});if(!r.ok){const t=await r.json();throw new Error(t.message||"Erreur InPay")}return r.json()},onSuccess:r=>{r.inpayUrl&&(window.location.href=r.inpayUrl)},onError:r=>i({title:`Erreur ${wr}`,description:r.message,variant:"destructive"})}),z=N({mutationFn:async r=>{if(!A||!K.trim())throw new Error("Sélectionnez un opérateur et saisissez votre numéro");const t=await v("POST","/api/ashtechpay/collect",{amount:Number(o),country:We,operator:A,phone:K.trim(),depositId:R||void 0,otp:r||void 0});if(!t.ok){const a=await t.json();throw new Error(a.message||"Erreur AshtechPay")}return t.json()},onSuccess:r=>{_(r.depositId),Te(r.message||""),Oe(r.ussdCode||""),r.waveUrl?(hr(r.waveUrl),s("ashtech-redirect")):r.requiresOtp?s("ashtech-otp"):(U(!0),H(r.status||"pending"),s("ashtech-waiting"))},onError:r=>{if(r.data?.requiresOtp){_(r.data.depositId||R),Oe(r.data.ussdCode||""),Te(r.message||"Composez le code indiqué puis saisissez le code OTP."),Le(""),s("ashtech-otp");return}i({title:`Erreur ${De}`,description:r.message,variant:"destructive"})}}),be=N({mutationFn:async()=>{if(!b)throw new Error("Sélectionnez un opérateur");const r=await v("POST","/api/sendavapay/create",{amount:Number(o),country:k,operatorId:b.id,operatorName:b.name,payerPhone:ce});if(!r.ok){const w=await r.json();throw new Error(w.message||"Erreur création paiement")}const t=await r.json();B(t.depositId),W(t.paymentToken);const a=await v("POST","/api/sendavapay/initiate",{paymentToken:t.paymentToken,payerCountry:k,operatorId:b.id,depositId:t.depositId,payerPhone:ce});if(!a.ok){const w=await a.json();throw new Error(w.message||"Erreur initiation paiement")}return a.json()},onSuccess:r=>{const t=b?.name?.toLowerCase().includes("wave");r.requiresRedirect&&r.redirectUrl&&t?(cr(r.redirectUrl),s("sv-redirect")):r.requiresRedirect&&!t?(y(!0),s("sv-waiting")):r.requiresOtp&&r.otpToken?(de(r.otpToken),sr(r.ussdCode||""),ir(r.message||""),s("sv-otp")):r.success?(y(!0),s("sv-waiting")):i({title:"Erreur",description:r.error||r.message||"Erreur paiement",variant:"destructive"})},onError:r=>i({title:"Erreur",description:r.message,variant:"destructive"})}),ye=N({mutationFn:async()=>{if(!le)throw new Error("Token de paiement manquant");const r=await v("POST","/api/sendavapay/retry",{paymentToken:le,depositId:O});if(!r.ok){const t=await r.json();throw new Error(t.message||"Erreur retry")}return r.json()},onSuccess:()=>{ue(""),de(""),T(""),y(!1),s("sv-operator"),i({title:"Prêt à réessayer",description:"Sélectionnez un opérateur et relancez le paiement."})},onError:r=>i({title:"Erreur retry",description:r.message,variant:"destructive"})}),we=N({mutationFn:async()=>{const r=await v("POST","/api/sendavapay/submit-otp",{otpToken:ar,otp:pe,depositId:O});if(!r.ok){const t=await r.json();throw new Error(t.message||"Erreur OTP")}return r.json()},onSuccess:()=>{y(!0),s("sv-waiting")},onError:r=>i({title:"Erreur OTP",description:r.message,variant:"destructive"})}),Lr=()=>{if(!o||Number(o)<q){i({title:"Montant invalide",description:`Le montant minimum est de ${q.toLocaleString()} ${h}.`,variant:"destructive"});return}if(Fe&&(!Number.isInteger(Number(o))||Number(o)%5!==0)){i({title:"Montant InPay invalide",description:"Saisissez un montant entier, par exemple 300, 305 ou 310 FCFA.",variant:"destructive"});return}if(qe&&!Number.isInteger(Number(o))){i({title:"Montant invalide",description:"Pour ce paiement, saisissez un montant entier en FCFA.",variant:"destructive"});return}_e()},_e=()=>{if(!f){i({title:"Pays requis",description:"Sélectionnez le pays depuis lequel vous effectuez le paiement.",variant:"destructive"});return}if(qe){if(p?.country?.toUpperCase()!==d.toUpperCase()){i({title:"Pays du compte différent",description:"Le pays du paiement doit correspondre au pays enregistré sur votre compte.",variant:"destructive"});return}if(!Je(p?.phone,d)){i({title:"Numéro du compte invalide",description:"Le numéro enregistré ne correspond pas au format attendu pour ce pays. Vérifiez-le dans votre compte.",variant:"destructive"});return}ge.mutate();return}if(Fe){fe.mutate();return}if(fr){P.mutate();return}er(!0)},Or=r=>{const t=r.toLowerCase();return t.includes("tmoney")||t.includes("t-money")?"/operators/tmoney.png":t.includes("moov")?"/operators/moov.jpg":t.includes("orange")?"/operators/orange.png":t.includes("mtn")?"/operators/mtn.png":t.includes("airtel")?"/operators/airtel.png":t.includes("wave")?"/operators/wave.png":null},Tr=()=>{if(!ie.trim()){i({title:"Numéro requis",description:"Entrez le numéro depuis lequel vous avez payé",variant:"destructive"});return}if(!oe.trim()){i({title:"Référence requise",description:"Saisissez la référence ou l’identifiant de la transaction.",variant:"destructive"});return}xe.mutate()};return p?se?e.jsxs("div",{className:"fixed inset-0 z-[100] flex h-[100dvh] w-full items-center justify-center overflow-hidden bg-[#eeeeee]",role:"status","aria-label":"Chargement du paiement",children:[e.jsx("svg",{viewBox:"0 0 48 48",className:"h-11 w-11 animate-spin","aria-hidden":"true",children:e.jsxs("g",{stroke:"#173956",strokeWidth:"4",strokeLinecap:"round",children:[e.jsx("path",{d:"M24 5v7",opacity:".35"}),e.jsx("path",{d:"M37.4 10.6l-5 5",opacity:".45"}),e.jsx("path",{d:"M43 24h-7",opacity:".55"}),e.jsx("path",{d:"M37.4 37.4l-5-5",opacity:".65"}),e.jsx("path",{d:"M24 43v-7",opacity:".75"}),e.jsx("path",{d:"M10.6 37.4l5-5",opacity:".85"}),e.jsx("path",{d:"M5 24h7",opacity:".95"}),e.jsx("path",{d:"M10.6 10.6l5 5"})]})}),e.jsx("span",{className:"sr-only",children:"Chargement…"})]}):c==="amount"?e.jsxs(e.Fragment,{children:[e.jsxs("main",{className:"recharge-reference min-h-screen bg-[#f7f6f3]",children:[e.jsx("style",{children:`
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
          background: ${m};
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
          border-color: ${Xe};
          background: ${m};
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
          background: ${m};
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
      `}),e.jsxs("div",{className:"recharge-screen",children:[e.jsxs("header",{className:"recharge-topbar",children:[e.jsxs("button",{type:"button",className:"recharge-back",onClick:()=>ae("/account"),"aria-label":"Retour","data-testid":"button-back-deposit",children:[e.jsx(x,{className:"h-6 w-6","aria-hidden":"true"}),e.jsx("span",{className:"recharge-back-label",children:"Retour"})]}),e.jsx("h1",{className:"recharge-page-title",children:"Paiement"})]}),e.jsxs("section",{className:"balance-card","aria-label":"Solde actuel",children:[e.jsx("span",{className:"balance-label",children:"Solde actuel"}),e.jsxs("strong",{className:"balance-value",children:[Number.parseFloat(p.balance||"0").toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2})," ",h]})]}),e.jsxs("section",{className:"amount-panel","aria-label":"Montant de recharge",children:[e.jsxs("div",{className:"amount-heading",children:[e.jsx("span",{children:"Montant de la recharge"}),e.jsx("span",{className:"amount-heading-balance",children:"Actifs totaux"})]}),e.jsxs("label",{className:"amount-input",children:[e.jsx("span",{className:"currency-prefix",children:h}),e.jsx("input",{type:"number",inputMode:"numeric",value:o,onChange:r=>j(r.target.value?Number(r.target.value):""),placeholder:"Saisir un autre montant","aria-label":"Montant de recharge"})]}),e.jsx("div",{className:"preset-grid",children:xr.map(r=>e.jsxs("button",{className:`preset ${o===r?"active":""}`,type:"button",onClick:()=>j(r),"aria-pressed":o===r,children:[r.toLocaleString("fr-FR")," ",h]},r))}),e.jsx("section",{className:"country-panel","aria-label":"Pays du paiement",children:e.jsxs("button",{ref:rr,type:"button",className:"country-select-button",onClick:()=>I(!0),"aria-haspopup":"dialog","aria-expanded":G,"aria-label":`Sélectionner le pays du paiement${F?`, actuellement ${F.name}`:""}`,"data-testid":"button-deposit-country",children:[e.jsx(Yr,{"aria-hidden":"true",className:"country-select-icon"}),e.jsxs("span",{className:"country-select-copy",children:[e.jsx("span",{className:"country-label",children:"Pays du paiement :"}),e.jsx("span",{className:"country-selected-value",children:F?`${F.name} · ${F.currency}`:"Sélectionner un pays"})]}),e.jsx(Kr,{"aria-hidden":"true",className:"country-select-chevron"})]})}),e.jsx("button",{type:"button",className:"continue",onClick:Lr,disabled:!f||fe.isPending||P.isPending||ge.isPending,children:fe.isPending||P.isPending||ge.isPending?e.jsxs(e.Fragment,{children:[e.jsx(g,{"aria-hidden":"true",className:"continue-loader"})," Chargement…"]}):"Déposez maintenant"}),e.jsxs("section",{className:"instructions","aria-label":"Instructions de recharge",children:[e.jsxs("p",{className:"instruction",children:[e.jsx("span",{className:"instruction-number",children:"1."})," Montant minimum de recharge : ",e.jsxs("strong",{children:[q.toLocaleString("fr-FR")," ",h]}),"."]}),e.jsxs("p",{className:"instruction",children:[e.jsx("span",{className:"instruction-number",children:"2."})," Le service de recharge est disponible 24h/24 et 7j/7. Vous pouvez soumettre une demande de recharge à tout moment."]}),e.jsxs("p",{className:"instruction",children:[e.jsx("span",{className:"instruction-number",children:"3."})," Avant chaque recharge, vérifiez les dernières informations du compte de réception affichées sur la plateforme."]}),e.jsxs("p",{className:"instruction",children:[e.jsx("span",{className:"instruction-number",children:"4."})," Après le paiement, le système traite généralement la transaction dans un délai ",e.jsx("strong",{children:"de 10 à 30 minutes"}),"."]}),e.jsxs("p",{className:"instruction",children:[e.jsx("span",{className:"instruction-number",children:"5."})," Effectuez vos rechargements et transactions uniquement via l’application officielle de la plateforme."]})]})]})]}),G&&Gr.createPortal(e.jsx("div",{className:"deposit-country-overlay",role:"presentation",onClick:()=>I(!1),children:e.jsxs("section",{ref:V,className:"deposit-country-dialog",role:"dialog","aria-modal":"true","aria-labelledby":"deposit-country-title",tabIndex:-1,onClick:r=>r.stopPropagation(),children:[e.jsxs("header",{className:"deposit-country-dialog-header",children:[e.jsx("h2",{id:"deposit-country-title",children:"Sélectionner un pays"}),e.jsx("button",{type:"button",className:"deposit-country-close",onClick:()=>I(!1),"aria-label":"Fermer la sélection du pays",children:e.jsx(_r,{"aria-hidden":"true"})})]}),e.jsx("div",{className:"deposit-country-list","aria-label":"Pays disponibles",children:mr?e.jsx("p",{className:"deposit-country-empty",role:"status",children:"Chargement des pays…"}):S.length?S.slice().sort((r,t)=>r.name.localeCompare(t.name,"fr")).map(r=>{const t=r.code===f;return e.jsxs("button",{type:"button",className:`deposit-country-option${t?" is-selected":""}`,onClick:()=>{Ne(r.code),I(!1)},"aria-pressed":t,"data-testid":`deposit-country-option-${r.code}`,children:[e.jsx("span",{className:"deposit-country-flag","aria-hidden":"true",children:e.jsx("img",{src:`https://flagcdn.com/${r.code.toLowerCase()}.svg`,alt:"",loading:"lazy",decoding:"async"})}),e.jsx("span",{className:"deposit-country-name",children:r.name}),e.jsx("span",{className:"deposit-country-currency",children:r.currency}),t&&e.jsx(Hr,{"aria-hidden":"true",className:"deposit-country-check"})]},r.code)}):e.jsx(ee,{size:"compact",className:"deposit-country-empty",children:"Aucun pays de dépôt actif."})})]})}),document.body)]}),e.jsx(Vr,{}),e.jsx(Br,{showGift:!1})]}):c==="select"?e.jsxs("div",{className:"min-h-screen bg-white",children:[e.jsxs("header",{className:"flex items-center justify-between border-b border-gray-100 bg-white px-4 py-4",children:[e.jsxs("button",{className:"flex items-center gap-1 text-gray-800",onClick:()=>s("amount"),children:[e.jsx(x,{className:"h-5 w-5"}),e.jsx("span",{className:"font-semibold text-base",children:"Choisir le pays"})]}),e.jsx($,{href:"/history",children:e.jsx("button",{className:"rounded-full border border-[#00CC2C] px-3 py-1.5 text-xs font-semibold text-[#00CC2C]",children:"Historique"})})]}),e.jsxs("div",{className:"mx-4 mt-4 flex items-center justify-between rounded-xl border border-orange-100 bg-orange-50 p-4",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-xs text-gray-500",children:"Montant à déposer"}),e.jsxs("p",{className:"text-xl font-bold text-[#00CC2C]",children:[Number(o).toLocaleString()," FCFA"]})]}),e.jsx("button",{onClick:()=>s("amount"),className:"text-xs text-[#00CC2C] underline",children:"Modifier"})]}),e.jsxs("div",{className:"p-4",children:[e.jsxs("div",{className:"rounded-2xl border-2 border-[#00CC2C] bg-green-50 p-4",children:[e.jsx("p",{className:"mb-2 text-sm font-bold text-gray-900",children:"Pays du paiement"}),e.jsxs("select",{value:f,onChange:r=>Ne(r.target.value),className:"w-full appearance-none rounded-xl border border-gray-300 bg-white px-4 py-4 text-sm text-gray-700 outline-none",children:[e.jsx("option",{value:"",children:"Sélectionnez un pays"}),S.map(r=>e.jsxs("option",{value:r.code,children:[r.name," (",r.currency,")"]},r.code))]}),e.jsx("p",{className:"mt-2 text-xs text-gray-500",children:"Seuls les pays activés par l’administration sont affichés."})]}),e.jsx("button",{onClick:_e,disabled:!f,className:"mt-5 w-full rounded-xl bg-[#00CC2C] py-3 font-semibold text-white disabled:opacity-50",children:"Recharger maintenant"})]})]}):c==="form"&&l?e.jsxs("div",{className:"min-h-screen bg-white",children:[e.jsx("header",{className:"flex items-center justify-between px-4 py-4 bg-white border-b border-gray-100",children:e.jsxs("button",{className:"flex items-center gap-1 text-gray-800",onClick:()=>s("select"),children:[e.jsx(x,{className:"w-5 h-5"}),e.jsx("span",{className:"font-semibold text-base",children:"Confirmer le paiement"})]})}),e.jsxs("div",{className:"p-4 space-y-4 pb-10",children:[e.jsxs("div",{className:"rounded-xl border border-orange-100 bg-orange-50 p-4 flex items-center gap-3",children:[l.logoUrl?e.jsx("img",{src:l.logoUrl,alt:l.operatorName,className:"w-10 h-10 rounded-lg object-contain"}):e.jsx("div",{className:"w-10 h-10 rounded-lg bg-white flex items-center justify-center border border-orange-100",children:e.jsx(re,{className:"w-5 h-5 text-[#00CC2C]"})}),e.jsxs("div",{className:"flex-1",children:[e.jsx("p",{className:"text-xs text-gray-500",children:l.paymentLink?"Lien de paiement":"Numéro destinataire"}),l.paymentLink?e.jsxs("a",{href:l.paymentLink,target:"_blank",rel:"noreferrer",className:"mt-1 flex items-center gap-1 text-sm font-bold text-[#00CC2C] underline",children:[e.jsx(E,{className:"h-4 w-4"})," Ouvrir le lien de paiement"]}):e.jsxs("p",{className:"font-bold text-[#00CC2C] text-sm",children:[l.operatorName," — ",l.phone]}),e.jsx("p",{className:"text-xs text-gray-500",children:l.ownerName})]}),e.jsxs("div",{className:"text-right",children:[e.jsx("p",{className:"text-xs text-gray-500",children:"Montant"}),e.jsxs("p",{className:"font-bold text-gray-800",children:[Number(o).toLocaleString()," ",h]})]})]}),e.jsxs("div",{children:[e.jsx("p",{className:"text-sm font-semibold text-gray-800 mb-2",children:"Votre numéro payeur"}),e.jsxs("div",{className:"border border-gray-300 rounded-md flex items-center overflow-hidden bg-white",children:[e.jsx(re,{className:"w-4 h-4 text-gray-400 ml-4"}),e.jsx("input",{type:"tel",value:ie,onChange:r=>Ce(r.target.value),placeholder:"Numéro depuis lequel vous avez payé",className:"flex-1 px-3 py-4 text-sm text-gray-700 outline-none bg-transparent"})]})]}),e.jsxs("div",{children:[e.jsxs("p",{className:"text-sm font-semibold text-gray-800 mb-2",children:["Référence / ID transaction ",e.jsx("span",{className:"text-red-500",children:"*"})]}),e.jsx("input",{type:"text",value:oe,onChange:r=>Pe(r.target.value),placeholder:"Numéro de référence de la transaction",required:!0,className:"w-full border border-gray-300 rounded-md px-4 py-4 text-sm text-gray-700 outline-none bg-white"})]}),e.jsxs("div",{children:[e.jsxs("p",{className:"text-sm font-semibold text-gray-800 mb-2",children:["Message reçu après paiement ",e.jsx("span",{className:"text-gray-400 font-normal",children:"(optionnel)"})]}),e.jsx("textarea",{value:ke,onChange:r=>Se(r.target.value),placeholder:"Collez ici le SMS ou message de confirmation reçu...",rows:3,className:"w-full border border-gray-300 rounded-md px-4 py-3 text-sm text-gray-700 outline-none bg-white resize-none"})]}),e.jsx("button",{onClick:Tr,disabled:xe.isPending,className:"w-full py-5 rounded-full text-white font-bold text-base shadow-lg disabled:opacity-50",style:{background:m},children:xe.isPending?e.jsxs("span",{className:"flex items-center justify-center gap-2",children:[e.jsx(g,{className:"w-5 h-5 animate-spin"})," Envoi en cours..."]}):e.jsxs("span",{className:"flex items-center justify-center gap-2",children:[e.jsx(Jr,{className:"w-5 h-5"})," Soumettre ma demande"]})})]})]}):c==="westpay"?e.jsxs("div",{className:"min-h-screen bg-white",children:[e.jsx("header",{className:"flex items-center justify-between px-4 py-4 bg-white border-b border-gray-100",children:e.jsxs("button",{className:"flex items-center gap-1 text-gray-800",onClick:()=>s("select"),children:[e.jsx(x,{className:"w-5 h-5"}),e.jsx("span",{className:"font-semibold text-base",children:Q})]})}),e.jsxs("div",{className:"p-4 space-y-5 pb-10",children:[e.jsxs("div",{className:"mx-0 rounded-xl p-4 border border-orange-100 bg-orange-50 flex items-center justify-between",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-xs text-gray-500",children:"Montant à déposer"}),e.jsxs("p",{className:"text-xl font-bold text-[#00CC2C]",children:[Number(o).toLocaleString()," ",h]})]}),e.jsx("button",{onClick:()=>s("amount"),className:"text-xs text-[#00CC2C] underline",children:"Modifier"})]}),e.jsxs("div",{className:"rounded-xl border border-gray-100 bg-gray-50 p-4 space-y-2",children:[e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx(Qr,{className:"w-5 h-5 text-[#00CC2C]"}),e.jsx("p",{className:"font-semibold text-gray-900 text-sm",children:"Comment ça marche ?"})]}),e.jsxs("p",{className:"text-xs text-gray-600 leading-relaxed",children:["1. Cliquez ",e.jsxs("strong",{children:["Payer avec ",Q]})," — vous serez redirigé vers la page de paiement sécurisée."]}),e.jsx("p",{className:"text-xs text-gray-600 leading-relaxed",children:"2. Entrez votre numéro Mobile Money et validez le paiement USSD depuis votre téléphone."}),e.jsx("p",{className:"text-xs text-gray-600 leading-relaxed",children:"3. Après paiement, vous serez automatiquement redirigé ici. Votre solde est crédité après confirmation."})]}),e.jsx("button",{onClick:()=>P.mutate(),disabled:P.isPending,className:"w-full py-5 rounded-full text-white font-bold text-base shadow-lg disabled:opacity-40 flex items-center justify-center gap-2",style:{background:m},children:P.isPending?e.jsxs(e.Fragment,{children:[e.jsx(g,{className:"w-5 h-5 animate-spin"})," Redirection en cours..."]}):e.jsxs(e.Fragment,{children:[e.jsx(E,{className:"w-5 h-5"})," Payer avec ",Q]})}),e.jsxs("p",{className:"text-xs text-center text-gray-400",children:["Paiement sécurisé via ",Q," — USSD Mobile Money"]})]})]}):c==="ashtech-operator"?e.jsxs("div",{className:"min-h-screen bg-white",children:[e.jsxs("header",{className:"flex items-center justify-between px-4 py-4 bg-white border-b border-gray-100",children:[e.jsxs("button",{className:"flex items-center gap-1 text-gray-800",onClick:()=>s("select"),children:[e.jsx(x,{className:"w-5 h-5"}),e.jsx("span",{className:"font-semibold text-base",children:De})]}),e.jsx($,{href:"/history",children:e.jsx("button",{className:"text-xs text-[#00CC2C] font-semibold px-3 py-1.5 rounded-full border border-[#00CC2C]",children:"Historique"})})]}),e.jsxs("div",{className:"mx-4 mt-4 rounded-xl p-4 border border-orange-100 bg-orange-50 flex items-center justify-between",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-xs text-gray-500",children:"Montant à déposer"}),e.jsxs("p",{className:"text-xl font-bold text-[#00CC2C]",children:[Number(o).toLocaleString()," ",h]})]}),e.jsx("button",{onClick:()=>s("amount"),className:"text-xs text-[#00CC2C] underline",children:"Modifier"})]}),e.jsxs("div",{className:"p-4 space-y-4 pb-10",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-sm font-semibold text-gray-800 mb-2",children:"Pays"}),zr?e.jsx(g,{className:"w-6 h-6 animate-spin text-[#00CC2C] mx-auto"}):Ve?e.jsxs("div",{className:"rounded-xl border border-red-200 bg-red-50 p-4 text-center text-sm text-red-700",children:[e.jsx("p",{children:"Impossible de charger les pays et opérateurs AshtechPay."}),e.jsx("button",{type:"button",onClick:()=>{Er()},className:"mt-2 font-semibold underline",children:"Réessayer"})]}):J.length===0?e.jsx(ee,{size:"compact",className:"text-sm text-gray-400 text-center py-5",children:"Aucun pays AshtechPay actif n’est disponible."}):e.jsx("select",{value:We,onChange:r=>{dr(r.target.value),Ie("")},className:"w-full border border-gray-300 rounded-md px-4 py-4 text-sm text-gray-700 outline-none bg-white appearance-none",children:J.map(r=>e.jsxs("option",{value:r.code,children:[r.name," (",r.currency,")"]},r.code))})]}),e.jsxs("div",{children:[e.jsx("p",{className:"text-sm font-semibold text-gray-800 mb-2",children:"Numéro Mobile Money"}),e.jsxs("div",{className:"border border-gray-300 rounded-md flex items-center overflow-hidden bg-white",children:[e.jsx(re,{className:"w-4 h-4 text-gray-400 ml-4 flex-shrink-0"}),e.jsx("input",{type:"tel",inputMode:"numeric",value:K,onChange:r=>pr(r.target.value),placeholder:"Votre numéro Mobile Money",className:"flex-1 px-3 py-4 text-sm text-gray-700 outline-none bg-transparent"})]})]}),e.jsxs("div",{children:[e.jsx("p",{className:"text-sm font-semibold text-gray-800 mb-2",children:"Opérateur Mobile Money"}),Ve?null:Ke.length===0?e.jsx(ee,{size:"compact",className:"text-sm text-gray-400 text-center py-5",children:"Aucun opérateur disponible pour ce pays"}):e.jsx("div",{className:"space-y-2",children:Ke.map((r,t)=>{const a=typeof r=="string"?r:r.name||r.code||`Opérateur ${t+1}`;return e.jsxs("button",{onClick:()=>Ie(a),className:`w-full flex items-center justify-between px-4 py-4 rounded-xl border-2 ${A===a?"border-[#00CC2C] bg-green-50":"border-gray-200 bg-white"}`,children:[e.jsx("span",{className:"font-semibold text-gray-900 text-sm",children:a}),A===a&&e.jsx(ve,{className:"w-5 h-5 text-[#00CC2C]"})]},`${a}-${t}`)})})]}),e.jsx("button",{onClick:()=>z.mutate(void 0),disabled:!A||!K.trim()||z.isPending,className:"w-full py-5 rounded-full text-white font-bold text-base shadow-lg disabled:opacity-40",style:{background:m},children:z.isPending?e.jsxs("span",{className:"flex items-center justify-center gap-2",children:[e.jsx(g,{className:"w-5 h-5 animate-spin"})," Initiation en cours..."]}):"Initier le paiement"})]})]}):c==="ashtech-otp"?e.jsxs("div",{className:"min-h-screen bg-white",children:[e.jsx("header",{className:"flex items-center gap-2 px-4 py-4 bg-white border-b border-gray-100",children:e.jsxs("button",{onClick:()=>s("ashtech-operator"),className:"flex items-center gap-1 text-gray-800",children:[e.jsx(x,{className:"w-5 h-5"}),e.jsx("span",{className:"font-semibold text-base",children:"Code OTP"})]})}),e.jsxs("div",{className:"p-4 space-y-5 pb-10",children:[e.jsxs("div",{className:"rounded-2xl border-2 border-orange-200 bg-orange-50 p-4",children:[e.jsx("p",{className:"font-bold text-gray-900 text-sm mb-2",children:"Code à composer"}),me&&e.jsx("p",{className:"bg-white rounded-xl border border-orange-200 px-4 py-3 text-center font-mono font-black text-2xl text-[#00CC2C] tracking-widest",children:me}),e.jsx("p",{className:"text-sm text-gray-600 mt-3",children:me?"Composez ce code sur votre téléphone pour obtenir le code OTP, puis saisissez-le ci-dessous.":"Un code OTP vous a été envoyé. Saisissez-le ci-dessous."})]}),e.jsx("input",{type:"text",inputMode:"numeric",value:he,onChange:r=>Le(r.target.value),maxLength:8,placeholder:"Code OTP reçu par SMS",className:"w-full border-2 border-gray-200 rounded-xl px-4 py-4 text-center text-2xl tracking-widest font-black text-gray-800 outline-none bg-white focus:border-[#00CC2C]"}),e.jsx("button",{onClick:()=>z.mutate(he),disabled:!he.trim()||z.isPending,className:"w-full py-5 rounded-full text-white font-bold text-base shadow-lg disabled:opacity-40",style:{background:m},children:z.isPending?e.jsxs("span",{className:"flex items-center justify-center gap-2",children:[e.jsx(g,{className:"w-5 h-5 animate-spin"})," Vérification..."]}):"Valider le code OTP"})]})]}):c==="ashtech-redirect"?e.jsxs("div",{className:"min-h-screen bg-white flex flex-col",children:[e.jsx("header",{className:"flex items-center gap-2 px-4 py-4 bg-white border-b border-gray-100",children:e.jsxs("button",{onClick:()=>s("ashtech-operator"),className:"flex items-center gap-1 text-gray-800",children:[e.jsx(x,{className:"w-5 h-5"}),e.jsx("span",{className:"font-semibold text-base",children:"Finaliser le paiement"})]})}),e.jsxs("div",{className:"flex-1 flex flex-col items-center justify-center p-6 text-center space-y-6",children:[e.jsx("div",{className:"w-20 h-20 rounded-full bg-orange-100 flex items-center justify-center",children:e.jsx(E,{className:"w-10 h-10 text-[#00CC2C]"})}),e.jsxs("div",{children:[e.jsx("p",{className:"font-bold text-gray-900 text-xl mb-2",children:"Finaliser avec Wave"}),e.jsxs("p",{className:"text-sm text-gray-500",children:["Ouvrez la page Wave pour confirmer votre dépôt de ",e.jsxs("strong",{children:[Number(o).toLocaleString()," ",h]}),"."]})]}),e.jsxs("a",{href:ur,target:"_blank",rel:"noopener noreferrer",onClick:()=>{U(!0),s("ashtech-waiting")},className:"w-full py-5 rounded-full text-white font-bold text-base shadow-lg flex items-center justify-center gap-2",style:{background:m},children:[e.jsx(E,{className:"w-5 h-5"})," Ouvrir Wave"]})]})]}):c==="ashtech-waiting"?e.jsxs("div",{className:"min-h-screen bg-white flex flex-col",children:[e.jsx("header",{className:"flex items-center gap-2 px-4 py-4 bg-white border-b border-gray-100",children:e.jsx("span",{className:"font-semibold text-base text-gray-800",children:"Paiement en cours"})}),e.jsxs("div",{className:"flex-1 flex flex-col items-center justify-center p-6 text-center space-y-6",children:[e.jsx("div",{className:"w-20 h-20 rounded-full bg-orange-100 flex items-center justify-center",children:e.jsx(te,{className:"w-10 h-10 text-[#00CC2C] animate-spin",style:{animationDuration:"2s"}})}),e.jsxs("div",{children:[e.jsx("p",{className:"font-bold text-gray-900 text-xl",children:"En attente de confirmation"}),e.jsx("p",{className:"text-sm text-gray-500 mt-2",children:"Validez le paiement sur votre téléphone. Cette page se met à jour automatiquement."})]}),e.jsxs("div",{className:"flex gap-3 w-full",children:[e.jsx($,{href:"/history",className:"flex-1",children:e.jsx("button",{className:"w-full py-3 rounded-full border border-[#00CC2C] text-[#00CC2C] font-semibold text-sm",children:"Voir l'historique"})}),e.jsx("button",{onClick:()=>{s("amount"),j(""),_(null),U(!1),H("")},className:"flex-1 py-3 rounded-full bg-gray-100 text-gray-600 font-semibold text-sm",children:"Nouvelle recharge"})]})]})]}):c==="sv-operator"?e.jsxs("div",{className:"min-h-screen bg-white",children:[e.jsxs("header",{className:"flex items-center justify-between px-4 py-4 bg-white border-b border-gray-100",children:[e.jsxs("button",{className:"flex items-center gap-1 text-gray-800",onClick:()=>s("amount"),children:[e.jsx(x,{className:"w-5 h-5"}),e.jsx("span",{className:"font-semibold text-base",children:"Top up"})]}),e.jsx($,{href:"/history",children:e.jsx("button",{className:"text-xs text-[#00CC2C] font-semibold px-3 py-1.5 rounded-full border border-[#00CC2C]",children:"Historique"})})]}),e.jsxs("div",{className:"mx-4 mt-4 rounded-xl p-4 border border-orange-100 bg-orange-50 flex items-center justify-between",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-xs text-gray-500",children:"Montant à déposer"}),e.jsxs("p",{className:"text-xl font-bold text-[#00CC2C]",children:[Number(o).toLocaleString()," ",h]})]}),e.jsx("button",{onClick:()=>s("amount"),className:"text-xs text-[#00CC2C] underline",children:"Modifier"})]}),e.jsxs("div",{className:"p-4 space-y-4 pb-10",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-sm font-semibold text-gray-800 mb-2",children:"Pays"}),e.jsx("select",{value:k,onChange:r=>{tr(r.target.value),L(null)},className:"w-full border border-gray-300 rounded-md px-4 py-4 text-sm text-gray-700 outline-none bg-white appearance-none",children:S.map(r=>e.jsx("option",{value:r.code,children:r.name},r.code))})]}),e.jsxs("div",{children:[e.jsx("p",{className:"text-sm font-semibold text-gray-800 mb-2",children:"Numéro Mobile Money"}),e.jsxs("div",{className:"border border-gray-300 rounded-md flex items-center overflow-hidden bg-white",children:[e.jsx(re,{className:"w-4 h-4 text-gray-400 ml-4 flex-shrink-0"}),e.jsx("input",{type:"tel",inputMode:"numeric",value:ce,onChange:r=>nr(r.target.value),placeholder:"Numéro sur lequel envoyer la demande",className:"flex-1 px-3 py-4 text-sm text-gray-700 outline-none bg-transparent"})]})]}),e.jsxs("div",{children:[e.jsx("p",{className:"text-sm font-semibold text-gray-800 mb-2",children:"Opérateur Mobile Money"}),Sr?e.jsx("div",{className:"flex items-center justify-center py-8",children:e.jsx(g,{className:"w-6 h-6 animate-spin text-[#00CC2C]"})}):Ge.length===0?e.jsx("div",{className:"text-center py-8 text-gray-400",children:e.jsx(ee,{size:"compact",className:"text-sm",children:"Aucun opérateur disponible pour ce pays"})}):e.jsx("div",{className:"space-y-2",children:Ge.map(r=>{const t=Or(r.name);return e.jsxs("button",{onClick:()=>L(r),className:`w-full flex items-center justify-between px-4 py-4 rounded-xl border-2 transition-all ${b?.id===r.id?"border-[#00CC2C] bg-green-50":"border-gray-200 bg-white hover:border-green-200"}`,children:[e.jsxs("div",{className:"flex items-center gap-3",children:[t?e.jsx("img",{src:t,alt:r.name,className:"w-10 h-10 rounded-full object-cover border border-gray-100"}):e.jsx("div",{className:`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${b?.id===r.id?"bg-[#00CC2C] text-white":"bg-gray-100 text-gray-600"}`,children:r.name.charAt(0)}),e.jsxs("div",{className:"text-left",children:[e.jsx("p",{className:"font-semibold text-gray-900 text-sm",children:r.name}),r.requiresOtp&&e.jsx("p",{className:"text-xs text-[#00CC2C]",children:"Code OTP requis"})]})]}),b?.id===r.id&&e.jsx(ve,{className:"w-5 h-5 text-[#00CC2C]"})]},r.id)})})]}),e.jsx("button",{onClick:()=>be.mutate(),disabled:!b||be.isPending,className:"w-full py-5 rounded-full text-white font-bold text-base shadow-lg disabled:opacity-40",style:{background:m},children:be.isPending?e.jsxs("span",{className:"flex items-center justify-center gap-2",children:[e.jsx(g,{className:"w-5 h-5 animate-spin"})," Initiation en cours..."]}):e.jsxs("span",{className:"flex items-center justify-center gap-2",children:[e.jsx("img",{src:"/topup-icon.png",className:"w-6 h-6 object-contain",alt:"topup"})," Initier le paiement"]})})]})]}):c==="sv-otp"?e.jsxs("div",{className:"min-h-screen bg-white",children:[e.jsx("header",{className:"flex items-center gap-2 px-4 py-4 bg-white border-b border-gray-100",children:e.jsxs("button",{onClick:()=>s("sv-operator"),className:"flex items-center gap-1 text-gray-800",children:[e.jsx(x,{className:"w-5 h-5"}),e.jsx("span",{className:"font-semibold text-base",children:"Code OTP"})]})}),e.jsxs("div",{className:"p-4 space-y-5 pb-10",children:[e.jsxs("div",{className:"rounded-2xl border-2 border-orange-200 bg-orange-50 p-4",children:[e.jsxs("div",{className:"flex items-center gap-2 mb-3",children:[e.jsx("div",{className:"w-7 h-7 rounded-full bg-[#00CC2C] flex items-center justify-center flex-shrink-0",children:e.jsx("span",{className:"text-white font-bold text-xs",children:"1"})}),e.jsx("p",{className:"font-bold text-gray-900 text-sm",children:"Composez ce code sur votre téléphone"})]}),ze?e.jsxs("div",{className:"bg-white rounded-xl border border-orange-200 px-4 py-3 text-center",children:[e.jsx("p",{className:"font-mono font-black text-2xl text-[#00CC2C] tracking-widest",children:ze}),e.jsx("p",{className:"text-xs text-gray-400 mt-1",children:"Composez ce code USSD sur votre téléphone"})]}):e.jsxs("p",{className:"text-sm text-gray-600",children:["Composez le code USSD de votre opérateur (ex : ",e.jsx("span",{className:"font-mono font-bold text-[#00CC2C]",children:"*144#"}),") sur votre téléphone pour recevoir le code OTP par SMS."]})]}),e.jsxs("div",{className:"rounded-2xl border-2 border-orange-100 bg-orange-50 p-4",children:[e.jsxs("div",{className:"flex items-center gap-2 mb-3",children:[e.jsx("div",{className:"w-7 h-7 rounded-full bg-[#00CC2C] flex items-center justify-center flex-shrink-0",children:e.jsx("span",{className:"text-white font-bold text-xs",children:"2"})}),e.jsx("p",{className:"font-bold text-gray-900 text-sm",children:"Entrez le code OTP reçu par SMS"})]}),e.jsxs("p",{className:"text-xs text-gray-500 mb-3",children:["Après avoir composé le code, vous recevrez un SMS avec un code OTP. Saisissez-le ci-dessous pour confirmer le paiement de ",e.jsxs("strong",{children:[Number(o).toLocaleString()," ",h]}),"."]}),e.jsx("input",{type:"text",inputMode:"numeric",value:pe,onChange:r=>ue(r.target.value),placeholder:"Code OTP reçu par SMS",className:"w-full border-2 border-gray-200 rounded-xl px-4 py-4 text-center text-2xl tracking-widest font-black text-gray-800 outline-none bg-white focus:border-[#00CC2C]",maxLength:8})]}),e.jsx("button",{onClick:()=>we.mutate(),disabled:!pe.trim()||we.isPending,className:"w-full py-5 rounded-full text-white font-bold text-base shadow-lg disabled:opacity-40",style:{background:m},children:we.isPending?e.jsxs("span",{className:"flex items-center justify-center gap-2",children:[e.jsx(g,{className:"w-5 h-5 animate-spin"})," Vérification..."]}):"Valider le code OTP"})]})]}):c==="sv-redirect"?e.jsxs("div",{className:"min-h-screen bg-white flex flex-col",children:[e.jsx("header",{className:"flex items-center gap-2 px-4 py-4 bg-white border-b border-gray-100",children:e.jsxs("button",{onClick:()=>s("sv-operator"),className:"flex items-center gap-1 text-gray-800",children:[e.jsx(x,{className:"w-5 h-5"}),e.jsx("span",{className:"font-semibold text-base",children:"Finaliser le paiement"})]})}),e.jsxs("div",{className:"flex-1 flex flex-col items-center justify-center p-6 text-center space-y-6",children:[e.jsx("div",{className:"w-20 h-20 rounded-full bg-orange-100 flex items-center justify-center",children:e.jsx(E,{className:"w-10 h-10 text-[#00CC2C]"})}),e.jsxs("div",{children:[e.jsx("p",{className:"font-bold text-gray-900 text-xl mb-2",children:"Finaliser sur l'application"}),e.jsxs("p",{className:"text-sm text-gray-500",children:["Appuyez sur le bouton ci-dessous pour ouvrir la page de paiement de l'opérateur et confirmer votre dépôt de ",e.jsxs("strong",{children:[Number(o).toLocaleString()," ",h]}),"."]})]}),e.jsxs("a",{href:or,target:"_blank",rel:"noopener noreferrer",className:"w-full py-5 rounded-full text-white font-bold text-base shadow-lg flex items-center justify-center gap-2",style:{background:m},onClick:()=>{y(!0),s("sv-waiting")},children:[e.jsx(E,{className:"w-5 h-5"})," Ouvrir la page de paiement"]})]})]}):c==="sv-waiting"?e.jsxs("div",{className:"min-h-screen bg-white flex flex-col",children:[e.jsx("header",{className:"flex items-center gap-2 px-4 py-4 bg-white border-b border-gray-100",children:e.jsx("span",{className:"font-semibold text-base text-gray-800",children:"Paiement en cours"})}),e.jsx("div",{className:"flex-1 flex flex-col items-center justify-center p-6 text-center space-y-6",children:Ee==="approved"?e.jsxs(e.Fragment,{children:[e.jsx("div",{className:"w-20 h-20 rounded-full bg-green-100 flex items-center justify-center",children:e.jsx(ve,{className:"w-10 h-10 text-green-500"})}),e.jsxs("div",{children:[e.jsx("p",{className:"font-bold text-gray-900 text-xl",children:"Paiement confirmé !"}),e.jsxs("p",{className:"text-sm text-gray-500 mt-1",children:["Votre solde a été crédité de ",e.jsxs("strong",{children:[Number(o).toLocaleString()," ",h]})]})]})]}):Ee==="rejected"?e.jsxs(e.Fragment,{children:[e.jsx("div",{className:"w-20 h-20 rounded-full bg-red-100 flex items-center justify-center",children:e.jsx(te,{className:"w-10 h-10 text-red-400"})}),e.jsxs("div",{children:[e.jsx("p",{className:"font-bold text-gray-900 text-xl",children:"Paiement échoué"}),e.jsx("p",{className:"text-sm text-gray-500 mt-1",children:"Le paiement a été refusé ou annulé."})]}),e.jsxs("div",{className:"flex gap-3 w-full",children:[le&&e.jsxs("button",{onClick:()=>ye.mutate(),disabled:ye.isPending,className:"flex-1 py-3 rounded-full text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50",style:{background:m},children:[ye.isPending?e.jsx(g,{className:"w-4 h-4 animate-spin"}):e.jsx(te,{className:"w-4 h-4"}),"Réessayer"]}),e.jsx("button",{onClick:()=>{s("amount"),j(""),L(null),B(null),W(""),y(!1),T("")},className:"flex-1 py-3 rounded-full bg-gray-100 text-gray-600 font-semibold text-sm",children:"Nouvelle recharge"})]})]}):e.jsxs(e.Fragment,{children:[e.jsx("div",{className:"w-20 h-20 rounded-full bg-orange-100 flex items-center justify-center",children:e.jsx(te,{className:"w-10 h-10 text-[#00CC2C] animate-spin",style:{animationDuration:"2s"}})}),e.jsxs("div",{children:[e.jsx("p",{className:"font-bold text-gray-900 text-xl",children:"En attente de confirmation"}),e.jsxs("p",{className:"text-sm text-gray-500 mt-2",children:["Une demande de paiement de ",e.jsxs("strong",{children:[Number(o).toLocaleString()," ",h]})," a été envoyée sur votre téléphone.",e.jsx("br",{}),"Acceptez-la sur votre téléphone. Cette page se met à jour automatiquement."]})]}),e.jsxs("div",{className:"flex gap-3 w-full",children:[e.jsx($,{href:"/history",className:"flex-1",children:e.jsx("button",{className:"w-full py-3 rounded-full border border-[#00CC2C] text-[#00CC2C] font-semibold text-sm",children:"Voir l'historique"})}),e.jsx("button",{onClick:()=>{s("amount"),j(""),L(null),B(null),W(""),y(!1),T("")},className:"flex-1 py-3 rounded-full bg-gray-100 text-gray-600 font-semibold text-sm",children:"Nouvelle recharge"})]})]})})]}):null:null}export{jt as default};
