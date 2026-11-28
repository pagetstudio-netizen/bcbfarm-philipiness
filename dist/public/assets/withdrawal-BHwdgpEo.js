import{j as e,a as M,b as O,E as J,r as m,u as Q,c as N,L as H,q as K}from"./index-OXI3HLcs.js";import{u as Y}from"./useMutation-Dyct-CQs.js";import{g as X}from"./countries-CHSHL_Jy.js";import{D as Z,a as $,c as _}from"./dialog-BVz7t2s2.js";import{L as E}from"./loader-circle-gW7A0XzS.js";import{C as ee}from"./chevron-left-Bm3cKlWj.js";import"./x-B59x5y_q.js";import"./createLucideIcon-DOx1CcjS.js";const re="Africa/Ndjamena";function F(t,n){const i=t==null?"":String(t).trim();if(!/^\d+$/.test(i))throw new Error(`Le réglage ${n} des retraits est invalide.`);const w=Number(i);if(!Number.isInteger(w)||w<0||w>24)throw new Error(`Le réglage ${n} des retraits est invalide.`);return w}const te="Les banques ne traitent pas les retraits le dimanche. Veuillez réessayer lundi.";function ie(t,n){if(!Number.isFinite(t.getTime()))throw new Error("L’heure de la demande de retrait est invalide.");if(!n?.trim())throw new Error("Le fuseau horaire des retraits est invalide.");try{return new Intl.DateTimeFormat("en-US",{timeZone:n,weekday:"short"}).format(t)==="Sun"}catch{throw new Error("Le fuseau horaire des retraits est invalide.")}}function ae(t,n,i,w){const o=F(n,"d’ouverture"),x=F(i,"de fermeture");if(o>=24||x<=o||!w?.trim())throw new Error("La plage horaire des retraits est invalide.");if(!Number.isFinite(t.getTime()))throw new Error("L’heure de la demande de retrait est invalide.");let a;try{a=new Intl.DateTimeFormat("en-GB",{timeZone:w,hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(t)}catch{throw new Error("Le fuseau horaire des retraits est invalide.")}const p=Number(a.find(f=>f.type==="hour")?.value),b=Number(a.find(f=>f.type==="minute")?.value);if(!Number.isInteger(p)||!Number.isInteger(b))throw new Error("Impossible de déterminer l’heure locale des retraits.");const g=p*60+b;return g>=o*60&&g<x*60}const ne="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAAAXNSR0IArs4c6QAABeZJREFUaEPVWmtsFFUUPvfObHehiA1UsAiEgEopiVQeRdSApApCcWm33bYUKtBq6RatAokmGjFgggmJoE2621YolFe7XbYvBQGtDxIVeWhRKIUoIQjKmwLS7nZn5uos3Uphd+7M3amG+Tlzvu873z137p47dxEAYLiHL6S3gZz15kguksQi4IfxGEXKYyOJcE0UfWdaL1w64lr6vVfP8dLFwIKts0aYDIb5GOPpACQeAPHBkyQCAGqSJGm3x+er2Dj309/CNROWgdxK85gIg2E5AkhmSoSQXaKPrCzNqv2BCQ8ATAasayYZHxgSsxYQWsQq/C+OCESCCu8NYUl5bsNNrXyaDSzaOmsENkbsQYCGaRVTjCfwa0e7ZF73Yu1xLbyaDLxUOfupCAPXAICitIiojyWtHT7RvG5O/bdqMaoN5G2ZPZo38d8BQB+15Ixxfwke4cmyefVH1eBVGciyJ90fNcD4MwAarIY03BgC5JTnenvChpzPLtO4VBmwbU91M680tAxCPCeEVDmsNXNpcKqBl6uSpxt4bieNqCeei6JgLs2o36HETTVQ4Eo9BAjieyJBKieBJrvVPY7ZQJ7TPIXnDF9ShXowgAjiTEdm3e5QEooVyHdZNmGEqPOwB/MHQqQKh7U2R7OBOGsc/0xG7PmeW/PV2iatXztbBja7moVgiJAVkPsco8Hwo1qZnozz+nxj189pOKzJgM2ZnIU4bjMtsedjU2HayGQ4cfEobD5YDDc7bihC+hqjwBqfC2MGJcDOY9Wwq8VNkwBJIgtL0ms2aTKQ77Isxwi9S2MvSnEChzl/2NW2y1C+fy2cvNwSFPZIdBxkj38F+kcO8D/3Cu2wtD6bJgFAyAq7tWalNgPVKWswxq/R2HMnLoOxgyd1hYmSCJ8crYTPT9R1gz73aDIkxaWDgYvoun/47H4o27eaJgGSJH1Ukl67VJMBmyu1CCFYTGPHCMMLo+fAtJEp3UKbz/0EGw8UAYc4mDd+MYx+8PFuz/ccr4UdzdUgSD6aBBACxQ6ru1CTgXyXZTVGaBmVvTNg1MB4WDChEPoY+3ZB5CklEbFrysgPrnuuwqaDxXDsfJNaapAI+aDEWvOGJgM2l6UQIbRWtQoARPXqBzkJS2BE9KigsBMXj/hf9CttF7XQAiFkicNaU6TJAGsPFGpKaZkydyYqdkjTSrNqGzUZuNVCm65oGqrbgudPKISEoZP9d/af3gsVB4IOoAp6IrRfbx8UqrVWbCUKXJZvAKGnVajcFZI9bjE8MWyq//6+U1/B5kPFLDQy5qA9zT0xFFjRAMt7EBDSy4Akwasl6W47k4HOndhJln5IHwOktfWCd/i2gh3XmAzIIJvLsgoh9KbW+utiQOEXOJAPdUMjfwOKHhrTrPUzSvgGyJnWC97HlEZfNkE1IAflbTVP4Y3aNjbhGSCCT5DMHytsZFRXIBBoc1neQgi9p3YqhWOAEPKOw1qzSo2WqgoEiApcltWgsr1gNaDUuGn6IQvlPr86ZSXG+G3a6MyKy4QZo9L8YXW/bLmrOw2KV/HS3onTVIGu6eRMNiMOb1BaXnlsgKkPJ4GRN/k3LYpdJ4FzRBJtjoy6BtrA6GJAJllYPqO/qU+v9xFGuVpFu8UTUip4bq4oy959noWHqQK3CxVsTxVZhAMYe5r71naO8QrLQFv55Ic+vK/faUZtP+z1G1eG9s7Ze5aVg9mAZ1tiopGDBkDIxCreiRO8AplpymoM2i7TuJkNiFWJdoz1OKEB+avDei6zMY+WrC7LaIBEdCaWY4Tms4jeiZEIqeAyGkN+fVPSYK/APW+gKrEMh7uEdg6tJJFSLrOxgKWazBXwv8Q8ks8NQpwJq0yHEI9XBPN//hLL6cnLKN8LogOpGriIbQAQS0m9xSd2ZAVihHa49L8so8GSJNXPHvqn9aEdhjSh9C8UDy1U1s4fxjyFgomIzkQ7phx+hzPfdV1Gg5H9vmaSMSamdxIACX4Ui5Dnzz/a6ofo+IcPXSugpfR6xf4NunI2rw1d/cEAAAAASUVORK5CYII=",oe="/assets/bind_card_1795691641326-DX5CVadt.png";function de({open:t,onOpenChange:n,onAssociate:i}){return e.jsx(Z,{open:t,onOpenChange:n,children:e.jsxs($,{className:"withdrawal-account-reminder-dialog",overlayClassName:"withdrawal-account-reminder-overlay","aria-describedby":"withdrawal-account-reminder-description",children:[e.jsxs(_,{className:"withdrawal-account-reminder-title",children:[e.jsx("img",{src:ne,alt:""}),e.jsx("span",{children:"Petit rappel amical"})]}),e.jsx("img",{className:"withdrawal-account-reminder-illustration",src:oe,alt:""}),e.jsx("p",{id:"withdrawal-account-reminder-description",className:"withdrawal-account-reminder-description",children:"Vous n'avez pas encore associé votre compte de retrait. Veuillez l'associer d'abord."}),e.jsxs("div",{className:"withdrawal-account-reminder-actions",children:[e.jsx("button",{type:"button",className:"withdrawal-account-reminder-cancel",onClick:()=>n(!1),children:"Annuler"}),e.jsx("button",{type:"button",className:"withdrawal-account-reminder-associate",onClick:i,children:"Associer un compte"})]})]})})}function ue(){const{user:t,refreshUser:n}=M(),{toast:i}=O(),w=J(),[o,x]=m.useState(""),[a,p]=m.useState(null),[b,g]=m.useState(!1),[,f]=Q(),z=(t?X(t.country):null)?.currency||"XOF",v=z==="FCFA"?"XOF":z,h=v==="XOF"||v==="FCFA"?"FCFA":v,C=r=>r.toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2}),T=r=>r.toLocaleString("fr-FR",{minimumFractionDigits:0,maximumFractionDigits:2}),{data:c}=N({queryKey:["/api/settings/withdrawal"]}),y=c?.minWithdrawal??1500,S=c?.withdrawalFees??18,k=c?.withdrawalStartHour??9,A=c?.withdrawalEndHour??17,G=c?.maxWithdrawalsPerDay??2,I=c?.withdrawalTimezone||re,R=o?Math.round(Number(o)*(1-S/100)):0,W=o?Number(o)-R:0,L=r=>{if(!c?.disableSundayWithdrawals)return!1;try{return ie(r,I)}catch{return!1}},D=r=>{try{return ae(r,k,A,I)}catch{return!1}},{data:d=[],isLoading:P}=N({queryKey:["/api/wallets"]}),{data:B=[]}=N({queryKey:["/api/user/products"]}),q=B.some(r=>r.status==="active"&&r.daysRemaining>0&&r.productType==="stable");m.useEffect(()=>{if(t?.country.trim().toUpperCase()==="BJ"){if(d.length===0)return;const l=localStorage.getItem("selectedWalletId");if(l){const s=d.find(u=>u.id===Number(l));if(localStorage.removeItem("selectedWalletId"),s){p(s);return}}p(s=>s&&d.some(u=>u.id===s.id)?s:d.find(u=>u.isDefault)??null);return}const r=localStorage.getItem("selectedWalletId");if(r&&d.length>0){const l=d.find(s=>s.id===parseInt(r));l&&p(l),localStorage.removeItem("selectedWalletId")}},[d,t?.country]),m.useEffect(()=>{if(t?.country.trim().toUpperCase()!=="BJ"&&!a&&d.length>0){const r=d.find(l=>l.isDefault);r&&p(r)}},[d,a,t?.country]);const j=Y({mutationFn:async r=>{const l=await K("POST","/api/withdrawals",r),s=await l.json();if(!l.ok)throw new Error(s.message||"La demande de retrait a échoué.");return s},onSuccess:()=>{i({title:"Demande envoyée",description:"Votre demande de retrait a été envoyée."}),n(),w.invalidateQueries({queryKey:["/api/withdrawals"]}),x("")},onError:r=>i({title:r.status===423?"Retraits suspendus":"Erreur",description:r.message,variant:"destructive"})}),U=()=>{if(!a){if(d.length===0){g(!0);return}f("/wallet?from=withdrawal");return}if(c?.disableAllWithdrawals){i({title:"Retraits suspendus",description:c.withdrawalBlockReason||"Les retraits sont temporairement suspendus.",variant:"destructive"});return}const r=new Date;if(L(r)){i({title:"Retraits indisponibles",description:te,variant:"destructive"});return}if(!D(r)){i({title:"Horaires de retrait",description:`Les retraits sont disponibles de ${k}h à ${A}h, heure du Tchad.`,variant:"destructive"});return}if(!q){i({title:"Produit requis",description:"Vous devez avoir un produit à gains quotidiens actif pour effectuer un retrait.",variant:"destructive"});return}if(!o||o<y){i({title:"Montant invalide",description:`Le montant minimum est de ${y} ${h}`,variant:"destructive"});return}j.mutate({amount:Number(o),walletId:a.id})};if(P)return e.jsx("div",{className:"min-h-screen bg-black flex items-center justify-center",children:e.jsx(E,{className:"w-8 h-8 animate-spin text-[#efc85a]"})});if(!t)return null;const V=parseFloat(t?.balance||"0");return e.jsxs("main",{className:"withdraw-reference",children:[e.jsx("style",{children:`
        .withdraw-reference {
          color: #151515;
          font-family: Inter, Arial, sans-serif;
        }
        .withdraw-reference .withdraw-screen {
          width: 100%;
          max-width: 500px;
          min-height: 100vh;
          margin: 0 auto;
          overflow: hidden;
          background: #f7f4f2;
        }
        .withdraw-reference .withdraw-hero {
          position: relative;
          height: min(70.7vw, 354px);
          min-height: 283px;
          background: #ffca2b;
        }
        .withdraw-reference .history-button {
          position: absolute;
          z-index: 3;
          top: 14px;
          right: 16px;
          display: grid;
          width: 44px;
          height: 44px;
          place-items: center;
          border: 0;
          border-radius: 12px;
          background: rgba(255,255,255,.24);
        }
        .withdraw-reference .history-icon {
          position: relative;
          width: 30px;
          height: 30px;
          border: 2px solid #367c2b;
          border-radius: 4px;
          background: transparent;
        }
        .withdraw-reference .history-icon::before {
          position: absolute;
          top: 6px;
          left: 5px;
          width: 16px;
          height: 2px;
          content: "";
          background: #367c2b;
          box-shadow: 0 6px 0 #367c2b;
        }
        .withdraw-reference .history-icon::after {
          position: absolute;
          right: -7px;
          bottom: -7px;
          width: 11px;
          height: 11px;
          border: 2px solid #367c2b;
          border-radius: 50%;
          content: "";
          background: #ffde00;
        }
        .withdraw-reference .hero-art {
          position: relative;
          width: 100%;
          height: min(36.65vw, 183px);
          overflow: hidden;
        }
        .withdraw-reference .hero-art::before,
        .withdraw-reference .hero-art::after {
          position: absolute;
          content: "";
          border-radius: 42% 58% 52% 48%;
          background: #fdb900;
          transform: rotate(-12deg);
        }
        .withdraw-reference .hero-art::before {
          top: -24px;
          left: -25px;
          width: 168px;
          height: 128px;
          box-shadow:
            84px 23px 0 -20px #fdb900,
            330px 18px 0 5px rgba(255,255,255,.14);
        }
        .withdraw-reference .hero-art::after {
          top: 33px;
          right: 58px;
          width: 121px;
          height: 92px;
          background: rgba(255,255,255,.16);
          transform: rotate(18deg);
        }
        .withdraw-reference .hero-pattern {
          position: absolute;
          top: 10px;
          right: -24px;
          width: 205px;
          height: 145px;
          border-radius: 50%;
          background: rgba(255,255,255,.12);
          transform: rotate(-18deg);
        }
        .withdraw-reference .withdraw-title {
          position: absolute;
          z-index: 2;
          top: 82px;
          right: 0;
          left: 0;
          margin: 0;
          color: #111;
          font-size: 28px;
          font-weight: 500;
          line-height: 1;
          text-align: center;
        }
        .withdraw-reference .receipt-icon {
          position: absolute;
          z-index: 2;
          top: 15px;
          right: 25px;
          width: 25px;
          height: 31px;
          border: 3px solid #40b9cf;
          border-radius: 4px;
          transform: rotate(2deg);
        }
        .withdraw-reference .receipt-icon::before,
        .withdraw-reference .receipt-icon::after {
          position: absolute;
          left: 5px;
          content: "";
          width: 10px;
          height: 3px;
          border-radius: 3px;
          background: #367c2b;
        }
        .withdraw-reference .receipt-icon::before {
          top: 8px;
          box-shadow: 0 7px 0 #367c2b;
        }
        .withdraw-reference .receipt-icon::after {
          top: 20px;
          left: 12px;
          width: 6px;
          height: 6px;
          border: 2px solid #367c2b;
          border-radius: 50%;
          background: transparent;
        }
        .withdraw-reference .withdraw-back {
          position: absolute;
          z-index: 3;
          top: 85px;
          left: 24px;
          width: 40px;
          height: 40px;
          border: 0;
          background: transparent;
        }
        .withdraw-reference .withdraw-back::before {
          position: absolute;
          top: 14px;
          left: 9px;
          width: 14px;
          height: 14px;
          border-bottom: 3px solid #111;
          border-left: 3px solid #111;
          content: "";
          transform: rotate(45deg);
        }
        .withdraw-reference .balance-card {
          position: absolute;
          top: min(36.45vw, 182px);
          right: 16px;
          left: 16px;
          height: 160px;
          overflow: hidden;
          border: 2px solid rgba(255,255,255,.88);
          border-radius: 10px;
          background: linear-gradient(110deg, #ffde00 0%, #fff6bf 100%);
          box-shadow: 0 1px 2px rgba(202,151,0,.1);
        }
        .withdraw-reference .balance-label {
          margin: 29px 0 0 15px;
          color: #25591c;
          font-size: 23px;
          font-weight: 800;
          line-height: 1;
        }
        .withdraw-reference .balance-value {
          margin: 20px 0 0 15px;
          color: #25591c;
          font-size: 43px;
          font-weight: 800;
          line-height: .9;
        }
        .withdraw-reference .balance-value span {
          margin-left: 3px;
          font-size: 28px;
        }
        .withdraw-reference .wallet-mark {
          position: absolute;
          top: 14px;
          right: 14px;
          display: grid;
          width: 109px;
          height: 109px;
          place-items: center;
          border-radius: 50%;
          background: white;
        }
        .withdraw-reference .wallet-mark img {
          width: 67px;
          height: 67px;
          object-fit: contain;
        }
        .withdraw-reference .amount-panel {
          min-height: 154px;
          padding: 25px 35px 16px;
          background: white;
        }
        .withdraw-reference .amount-label {
          margin: 0 0 7px 9px;
          color: #c98e41;
          font-size: 16px;
          font-weight: 400;
        }
        .withdraw-reference .amount-field {
          display: flex;
          height: 54px;
          align-items: center;
          overflow: hidden;
          border-radius: 12px;
          background: #f3f0ee;
        }
        .withdraw-reference .amount-field input {
          width: 100%;
          min-width: 0;
          height: 100%;
          padding: 0 21px;
          border: 0;
          outline: 0;
          background: transparent;
          color: #656565;
          font-size: 19px;
        }
        .withdraw-reference .amount-field input::placeholder { color: #777; opacity: 1; }
        .withdraw-reference .amount-currency {
          padding-right: 20px;
          color: #767676;
          font-size: 24px;
        }
        .withdraw-reference .amount-details {
          display: flex;
          justify-content: space-between;
          margin-top: 14px;
          color: #191919;
          font-size: 14px;
        }
        .withdraw-reference .wallet-choice {
          display: flex;
          width: calc(100% - 32px);
          height: 53px;
          align-items: center;
          margin: 12px 16px 0;
          padding: 0 17px;
          border-radius: 5px;
          background: linear-gradient(112deg, #367c2b 0%, #25591c 100%);
          color: white;
          text-align: left;
          box-shadow: 0 1px 2px rgba(214,153,0,.15);
        }
        .withdraw-reference .wallet-choice img {
          width: 34px;
          height: 34px;
          margin-right: 10px;
          object-fit: contain;
        }
        .withdraw-reference .wallet-choice svg:last-child {
          width: 22px;
          height: 22px;
          margin-left: auto;
        }
        .withdraw-reference .wallet-copy {
          overflow: hidden;
          font-size: 16px;
          font-weight: 400;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .withdraw-reference .instructions {
          padding: 28px 9px 20px;
        }
        .withdraw-reference .instructions-title {
          margin-bottom: 29px;
          font-size: 17px;
          font-weight: 800;
        }
        .withdraw-reference .instructions-title::before {
          content: "💸";
          margin-right: 8px;
          font-size: 17px;
        }
        .withdraw-reference .instruction {
          position: relative;
          margin: 0 0 26px 28px;
          font-size: 17px;
          font-weight: 500;
          line-height: 1.65;
        }
        .withdraw-reference .instruction::before {
          content: "◆";
          position: absolute;
          top: 2px;
          left: -19px;
          color: #367c2b;
          font-size: 9px;
        }
        .withdraw-reference .instruction strong { font-weight: 800; }
        .withdraw-reference .submit {
          display: flex;
          width: calc(100% - 48px);
          min-height: 57px;
          align-items: center;
          justify-content: center;
          margin: 4px 24px 35px;
          border-radius: 29px;
          background: linear-gradient(112deg, #367c2b 0%, #25591c 100%);
          color: white;
          font-size: 17px;
          font-weight: 600;
        }
        .withdraw-reference .submit:disabled { opacity: .6; }
        @media (max-width: 360px) {
          .withdraw-reference .balance-card { right: 10px; left: 10px; }
          .withdraw-reference .wallet-mark { transform: scale(.82); transform-origin: top right; }
          .withdraw-reference .balance-label { font-size: 20px; }
          .withdraw-reference .balance-value { font-size: 37px; }
          .withdraw-reference .amount-panel { padding-right: 25px; padding-left: 25px; }
          .withdraw-reference .instruction { font-size: 15px; }
        }

        /* Light Scotgold layout matching the supplied withdrawal reference. */
        .withdraw-reference {
          --withdrawal-green: var(--jd-green, #367c2b);
          --withdrawal-green-dark: var(--jd-green-dark, #25591c);
          --withdrawal-yellow: var(--jd-yellow, #ffde00);
          --withdrawal-yellow-soft: var(--jd-yellow-soft, #fff6bf);
          min-height: 100dvh;
          background: #edf4e6;
          color: #20251f;
        }
        .withdraw-reference .withdraw-screen {
          width: min(100%, 500px);
          min-height: 100dvh;
          padding-bottom: 20px;
          background: #edf4e6;
        }
        .withdraw-reference .withdraw-hero {
          display: grid;
          height: 72px;
          min-height: 72px;
          place-items: center;
          border-bottom: 3px solid var(--withdrawal-green);
          background: var(--withdrawal-yellow);
        }
        .withdraw-reference .hero-art { display: none; }
        .withdraw-reference .withdraw-title {
          position: static;
          color: #1f2d1b;
          font-size: 23px;
          font-weight: 700;
          line-height: 1.1;
        }
        .withdraw-reference .history-button,
        .withdraw-reference .withdraw-back {
          top: 50%;
          display: grid;
          width: 44px;
          height: 44px;
          min-width: 44px;
          max-width: 44px;
          place-items: center;
          transform: translateY(-50%);
          border: 0;
          border-radius: 13px;
          background: var(--withdrawal-green);
          box-shadow: 0 2px 5px rgba(31, 65, 24, .2);
          color: #fff;
          text-decoration: none;
        }
        .withdraw-reference .history-button {
          right: 14px;
        }
        .withdraw-reference .history-button:hover,
        .withdraw-reference .withdraw-back:hover {
          opacity: .92;
          transform: translateY(-50%);
        }
        .withdraw-reference .history-button:focus-visible,
        .withdraw-reference .withdraw-back:focus-visible,
        .withdraw-reference .wallet-choice:focus-visible,
        .withdraw-reference .submit:focus-visible {
          outline: 3px solid #f4b33d;
          outline-offset: 3px;
        }
        .withdraw-reference .history-button img {
          display: block;
          width: 24px;
          height: 29px;
          object-fit: contain;
          filter: brightness(0) invert(1);
        }
        .withdraw-reference .withdraw-back {
          left: 14px;
          color: #fff;
        }
        .withdraw-reference .withdraw-back::before {
          display: none;
        }
        .withdraw-reference .withdraw-back svg {
          width: 25px;
          height: 25px;
          stroke-width: 2.8;
        }
        .withdraw-reference .balance-card {
          position: relative;
          top: auto;
          right: auto;
          left: auto;
          display: flex;
          min-height: 108px;
          height: auto;
          align-items: center;
          gap: 16px;
          margin: 12px 16px 0;
          padding: 16px 18px;
          border: 1px solid rgba(54, 124, 43, .16);
          border-radius: 14px;
          background: linear-gradient(110deg, var(--withdrawal-yellow) 0%, var(--withdrawal-yellow-soft) 100%);
          box-shadow: 0 3px 8px rgba(25, 70, 22, .1);
        }
        .withdraw-reference .wallet-mark {
          position: static;
          display: grid;
          width: 64px;
          height: 64px;
          flex: 0 0 64px;
          place-items: center;
          border-radius: 14px;
          background: #fff;
        }
        .withdraw-reference .wallet-mark img {
          width: 46px;
          height: 44px;
          object-fit: contain;
          filter: brightness(0) saturate(100%) invert(30%) sepia(25%) saturate(1071%) hue-rotate(65deg) brightness(94%) contrast(91%);
        }
        .withdraw-reference .balance-label {
          margin: 0;
          color: #486643;
          font-size: 15px;
          font-weight: 600;
          line-height: 1.2;
        }
        .withdraw-reference .balance-value {
          margin: 7px 0 0;
          color: var(--withdrawal-green-dark);
          font-size: clamp(29px, 8vw, 38px);
          font-weight: 800;
          letter-spacing: -.035em;
          line-height: 1;
          white-space: nowrap;
        }
        .withdraw-reference .wallet-panel {
          margin: 20px 20px 0;
        }
        .withdraw-reference .wallet-prompt {
          margin: 0 0 10px;
          color: #252c23;
          font-size: 17px;
          font-weight: 600;
          line-height: 1.4;
        }
        .withdraw-reference .wallet-choice {
          width: 100%;
          min-height: 54px;
          height: auto;
          gap: 12px;
          margin: 0;
          padding: 8px 13px;
          border: 1.5px solid rgba(54, 124, 43, .58);
          border-radius: 10px;
          background: #fff;
          box-shadow: 0 1px 3px rgba(25, 70, 22, .08);
          color: #273326;
        }
        .withdraw-reference .wallet-choice img {
          width: 32px;
          height: 31px;
          flex: 0 0 32px;
          margin: 0;
          object-fit: contain;
          filter: brightness(0) saturate(100%) invert(30%) sepia(25%) saturate(1071%) hue-rotate(65deg) brightness(94%) contrast(91%);
        }
        .withdraw-reference .wallet-choice svg:last-child {
          color: var(--withdrawal-green);
        }
        .withdraw-reference .wallet-copy {
          min-width: 0;
          font-size: 15px;
        }
        .withdraw-reference .amount-panel {
          min-height: 0;
          margin: 20px 20px 0;
          padding: 0;
          background: transparent;
        }
        .withdraw-reference .amount-label {
          margin: 0 0 8px;
          color: #252c23;
          font-size: 18px;
          font-weight: 700;
        }
        .withdraw-reference .amount-field {
          height: 58px;
          gap: 14px;
          padding: 0 14px;
          border: 1px solid rgba(54, 124, 43, .24);
          border-bottom: 2px solid var(--withdrawal-green);
          border-radius: 10px 10px 3px 3px;
          background: #fff;
        }
        .withdraw-reference .amount-field input {
          order: 2;
          flex: 1;
          padding: 0;
          color: #252c23;
          font-size: 17px;
        }
        .withdraw-reference .amount-field input::placeholder {
          color: #7a8078;
        }
        .withdraw-reference .amount-currency {
          order: 1;
          flex: 0 0 auto;
          padding: 0;
          color: var(--withdrawal-green);
          font-size: 25px;
          font-weight: 700;
        }
        .withdraw-reference .amount-details {
          flex-wrap: wrap;
          gap: 5px 14px;
          margin-top: 8px;
          color: #606a5d;
          font-size: 12px;
        }
        .withdraw-reference .submit {
          width: calc(100% - 56px);
          min-height: 56px;
          margin: 22px 28px 0;
          border-radius: 13px;
          background: linear-gradient(112deg, var(--withdrawal-green) 0%, var(--withdrawal-green-dark) 100%);
          box-shadow: 0 3px 8px rgba(25, 70, 22, .18);
          color: #fff;
          font-size: 19px;
          font-weight: 700;
        }
        .withdraw-reference .submit:hover:not(:disabled) {
          background: var(--withdrawal-green-dark);
        }
        .withdraw-reference .instructions {
          padding: 22px 20px 4px;
        }
        .withdraw-reference .instructions-title {
          margin: 0 0 12px;
          color: var(--withdrawal-green-dark);
          font-size: 16px;
          font-weight: 700;
        }
        .withdraw-reference .instructions-title::before {
          display: none;
        }
        .withdraw-reference .instructions-list {
          display: grid;
          gap: 9px;
          margin: 0;
          padding-left: 22px;
          color: #3f493c;
        }
        .withdraw-reference .instructions-list li {
          padding-left: 3px;
          font-size: 13px;
          font-weight: 400;
          line-height: 1.5;
        }
        .withdraw-reference .instructions-list li::marker {
          color: var(--withdrawal-green);
          font-weight: 700;
        }
        @media (max-width: 360px) {
          .withdraw-reference .balance-card {
            margin-right: 10px;
            margin-left: 10px;
            padding-right: 12px;
            padding-left: 12px;
          }
          .withdraw-reference .wallet-mark {
            transform: none;
          }
          .withdraw-reference .wallet-panel,
          .withdraw-reference .amount-panel,
          .withdraw-reference .instructions {
            margin-right: 14px;
            margin-left: 14px;
          }
        }

        /* Dark charcoal and gold layout from the supplied mobile reference. */
        .withdraw-reference {
          --withdrawal-gold: #efc85a;
          min-height: 100dvh;
          overflow-x: hidden;
          background: #111;
          color: #f4f1eb;
          font-family: Georgia, "Times New Roman", serif;
        }
        .withdraw-reference .withdraw-screen {
          width: min(100%, 432px);
          min-height: 100dvh;
          margin: 0 auto;
          padding: 30px 0 28px;
          overflow-x: hidden;
          background: #111;
        }
        .withdraw-reference .withdraw-header {
          height: 40px;
          margin: 0;
          padding-left: 10px;
        }
        .withdraw-reference .withdraw-back {
          position: static;
          display: grid;
          width: 40px;
          height: 40px;
          min-width: 40px;
          max-width: 40px;
          place-items: center;
          transform: none;
          border: 0;
          border-radius: 0;
          background: transparent;
          box-shadow: none;
          color: #f2f2f2;
        }
        .withdraw-reference .withdraw-back:hover {
          transform: none;
          opacity: .8;
        }
        .withdraw-reference .withdraw-back svg {
          width: 28px;
          height: 28px;
          stroke-width: 2.5;
        }
        .withdraw-reference .withdraw-top-row {
          display: grid;
          width: 100%;
          min-height: 140px;
          grid-template-columns: 34.5% 57.5%;
          column-gap: 4%;
          align-items: start;
          margin: 13px 0 21px 4%;
        }
        .withdraw-reference .balance-card {
          position: static;
          display: block;
          min-height: 0;
          height: auto;
          margin: 0;
          padding: 18px 0 0;
          overflow: visible;
          border: 0;
          border-radius: 0;
          background: transparent;
          box-shadow: none;
        }
        .withdraw-reference .balance-label {
          margin: 0;
          color: #aaa8a5;
          font-size: 17px;
          font-weight: 400;
          line-height: 1.15;
        }
        .withdraw-reference .balance-value {
          margin: 8px 0 0;
          color: #f6f4ef;
          font-size: 18px;
          font-weight: 700;
          letter-spacing: 0;
          line-height: 1.1;
          white-space: nowrap;
        }
        .withdraw-reference .wallet-edit {
          display: flex;
          width: 112px;
          height: 40px;
          align-items: center;
          justify-content: center;
          margin-top: 14px;
          padding: 0 10px;
          border: 0;
          border-radius: 23px;
          background: #252525;
          color: #f4f1eb;
          font-family: Georgia, "Times New Roman", serif;
          font-size: 18px;
          font-weight: 700;
          white-space: nowrap;
        }
        .withdraw-reference .amount-panel {
          box-sizing: border-box;
          width: 92%;
          min-height: 0;
          margin: 0 0 0 4%;
          padding: 23px 11px 24px;
          border-radius: 18px;
          background: #24232f;
          color: #f4f1eb;
        }
        .withdraw-reference .amount-field {
          height: 56px;
          gap: 14px;
          padding: 0 16px;
          border: 0;
          border-radius: 30px;
          background: #fff0c9;
        }
        .withdraw-reference .amount-field input {
          order: 2;
          flex: 1;
          min-width: 0;
          padding: 0;
          color: #151515;
          font-family: Arial, sans-serif;
          font-size: 17px;
          font-weight: 700;
        }
        .withdraw-reference .amount-field input::placeholder {
          color: #74716c;
          opacity: 1;
        }
        .withdraw-reference .amount-currency {
          order: 1;
          flex: 0 0 auto;
          padding: 0;
          color: #16130d;
          font-family: Georgia, "Times New Roman", serif;
          font-size: 20px;
          font-weight: 700;
        }
        .withdraw-reference .amount-details {
          display: none;
        }
        .withdraw-reference .wallet-panel {
          margin: 28px 0 0;
        }
        .withdraw-reference .wallet-prompt {
          margin: 0;
          color: #f5f3ee;
          font-family: Georgia, "Times New Roman", serif;
          font-size: 18px;
          font-weight: 700;
          line-height: 1.25;
        }
        .withdraw-reference .wallet-account-row {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 82px;
          gap: 10px;
          margin-top: 10px;
        }
        .withdraw-reference .wallet-account-number {
          display: flex;
          min-width: 0;
          height: 56px;
          align-items: center;
          overflow: hidden;
          padding: 0 18px;
          border-radius: 30px;
          background: #fff0c9;
          color: #171717;
          font-family: Arial, sans-serif;
          font-size: 17px;
          font-weight: 700;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .withdraw-reference .wallet-choice {
          display: flex;
          width: 82px;
          min-height: 56px;
          height: 56px;
          align-items: center;
          justify-content: center;
          margin: 0;
          padding: 0 5px;
          border: 0;
          border-radius: 6px;
          background: #1f1f20;
          box-shadow: none;
          color: #fff;
          font-family: Georgia, "Times New Roman", serif;
          font-size: 17px;
          font-weight: 700;
          white-space: nowrap;
        }
        .withdraw-reference .wallet-choice:hover {
          background: #2c2c2d;
        }
        .withdraw-reference .wallet-choice:focus-visible,
        .withdraw-reference .wallet-edit:focus-visible,
        .withdraw-reference .submit:focus-visible {
          outline: 2px solid #fff0c9;
          outline-offset: 3px;
        }
        .withdraw-reference .submit {
          width: 100%;
          min-height: 56px;
          height: 56px;
          margin: 50px 0 0;
          border-radius: 30px;
          background: var(--withdrawal-gold);
          box-shadow: none;
          color: #211b10;
          font-family: Georgia, "Times New Roman", serif;
          font-size: 18px;
          font-weight: 700;
        }
        .withdraw-reference .submit:hover:not(:disabled) {
          background: #f5d46d;
        }
        .withdraw-reference .instructions {
          padding: 23px 0 0;
        }
        .withdraw-reference .rules-heading {
          margin: 0 0 9px;
          color: #f4f1eb;
          font-family: Georgia, "Times New Roman", serif;
          font-size: 20px;
          font-weight: 700;
          line-height: 1.2;
        }
        .withdraw-reference .instructions-title {
          display: flex;
          align-items: center;
          gap: 7px;
          margin: 0;
          color: #ffe000;
          font-family: Georgia, "Times New Roman", serif;
          font-size: 19px;
          font-weight: 700;
          line-height: 1.25;
        }
        .withdraw-reference .instructions-title::before {
          display: none;
          content: none;
        }
        .withdraw-reference .instructions-list {
          display: block;
          margin: 22px 0 0;
          padding-left: 22px;
          color: #f6f4ef;
        }
        .withdraw-reference .instructions-list li {
          margin: 0 0 14px;
          padding-left: 0;
          color: #f6f4ef;
          font-family: Georgia, "Times New Roman", serif;
          font-size: 18px;
          font-weight: 400;
          line-height: 1.45;
        }
        .withdraw-reference .instructions-list li::marker {
          color: #ffe000;
          font-weight: 700;
        }
        .withdraw-reference .instructions-list strong {
          color: #ffe000;
          font-weight: 700;
        }
        @media (max-width: 360px) {
          .withdraw-reference .withdraw-screen {
            padding-top: 28px;
          }
          .withdraw-reference .wallet-account-row {
            grid-template-columns: minmax(0, 1fr) 74px;
            gap: 8px;
          }
          .withdraw-reference .wallet-choice {
            width: 74px;
            font-size: 16px;
          }
          .withdraw-reference .amount-panel {
            padding-right: 9px;
            padding-left: 9px;
          }
          .withdraw-reference .instructions-list li {
            font-size: 16px;
          }
        }

        .withdraw-reference {
          min-height: 100vh;
          overflow-x: hidden;
          background: #000;
          color: #f4f1eb;
          font-family: Georgia, "Times New Roman", serif;
        }
        .withdraw-reference .withdraw-screen {
          position: relative;
          isolation: isolate;
          width: min(100%, 432px);
          min-height: 100vh;
          margin: 0 auto;
          padding: 0 0 28px;
          overflow: hidden;
          background:
            radial-gradient(ellipse at 100% 78%, rgba(108, 75, 26, .18), transparent 34%),
            #000;
        }
        .withdraw-reference .withdraw-screen::before {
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
        .withdraw-reference .withdraw-screen > * {
          position: relative;
          z-index: 1;
        }
        .withdraw-reference .withdraw-header {
          position: relative;
          display: flex;
          height: 44px;
          align-items: center;
          justify-content: center;
          margin: 0;
          padding: 0;
          background: transparent;
        }
        .withdraw-reference .withdraw-back {
          position: absolute;
          top: 2px;
          left: 6px;
          width: 38px;
          height: 40px;
          min-width: 38px;
          max-width: 38px;
          transform: none;
          border: 0;
          border-radius: 0;
          background: transparent;
          box-shadow: none;
          color: #f5f2eb;
        }
        .withdraw-reference .withdraw-back:hover {
          opacity: .82;
          transform: none;
        }
        .withdraw-reference .withdraw-back svg {
          width: 25px;
          height: 25px;
          stroke-width: 2;
        }
        .withdraw-reference .withdraw-page-title {
          position: absolute;
          top: 50%;
          left: 50%;
          margin: 0;
          transform: translate(-50%, -50%);
          color: #f5f2eb;
          font-family: Georgia, "Times New Roman", serif;
          font-size: 20px;
          font-weight: 700;
          line-height: 1;
        }
        .withdraw-reference .withdraw-balance-card {
          display: flex;
          min-height: 85px;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 4px;
          margin: 16px 3% 0;
          border: 0;
          border-radius: 11px;
          padding: 8px 12px;
          background: linear-gradient(105deg, #dfb332 0%, #ffdc79 100%);
          color: #17130b;
        }
        .withdraw-reference .withdraw-balance-value {
          color: #15120d;
          font-size: clamp(21px, 5.3vw, 24px);
          font-weight: 700;
          line-height: 1.1;
          white-space: nowrap;
        }
        .withdraw-reference .withdraw-balance-label {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          color: #332917;
          font-size: clamp(14px, 3.6vw, 16px);
          line-height: 1.1;
        }
        .withdraw-reference .withdraw-balance-label img {
          display: block;
          width: 18px;
          height: 18px;
          object-fit: contain;
        }
        .withdraw-reference .amount-panel {
          width: auto;
          min-height: 0;
          margin: 18px 16px 0;
          padding: 0;
          background: transparent;
          color: #f4f1eb;
        }
        .withdraw-reference .withdraw-amount-heading {
          display: flex;
          min-height: 28px;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          margin: 0 0 15px;
          color: #e0bb50;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(16px, 4.35vw, 19px);
          font-weight: 400;
          line-height: 1.15;
        }
        .withdraw-reference .withdraw-amount-heading span:last-child {
          flex: 0 0 auto;
          font-size: clamp(14px, 3.9vw, 17px);
        }
        .withdraw-reference .withdraw-account-button {
          display: flex;
          width: 100%;
          height: 50px;
          align-items: center;
          overflow: hidden;
          margin: 0 0 15px;
          border: 1px solid #34322e;
          border-radius: 12px;
          padding: 0 21px;
          background: rgba(0, 0, 0, .72);
          color: #e3bd51;
          font-family: Georgia, "Times New Roman", serif;
          font-size: 15px;
          font-weight: 400;
          text-align: left;
          text-overflow: ellipsis;
          white-space: nowrap;
          cursor: pointer;
          transition: border-color 120ms ease, background-color 120ms ease;
        }
        .withdraw-reference .withdraw-account-button:hover {
          border-color: rgba(224, 187, 80, .7);
          background: #100e0a;
        }
        .withdraw-reference .amount-field {
          display: flex;
          width: 100%;
          height: 49px;
          align-items: center;
          gap: 10px;
          overflow: hidden;
          margin: 0;
          border: 0;
          border-radius: 12px;
          padding: 0 17px;
          background: #f2f1ef;
        }
        .withdraw-reference .amount-field input {
          order: 2;
          flex: 1;
          width: 100%;
          min-width: 0;
          height: 100%;
          padding: 0;
          border: 0;
          outline: 0;
          background: transparent;
          color: #24211d;
          font-family: Georgia, "Times New Roman", serif;
          font-size: 17px;
          font-weight: 400;
        }
        .withdraw-reference .amount-field input::placeholder {
          color: #85827c;
          opacity: 1;
        }
        .withdraw-reference .amount-currency {
          order: 1;
          flex: 0 0 auto;
          padding: 0;
          color: #dcb43f;
          font-family: Georgia, "Times New Roman", serif;
          font-size: 15px;
          font-weight: 700;
          white-space: nowrap;
        }
        .withdraw-reference .amount-details {
          display: flex;
          flex-direction: column;
          gap: 1px;
          margin: 11px 18px 0;
          color: #999795;
          font-family: Georgia, "Times New Roman", serif;
          font-size: 14px;
          font-weight: 400;
          line-height: 1.18;
        }
        .withdraw-reference .submit {
          display: flex;
          width: 100%;
          min-height: 47px;
          height: 47px;
          align-items: center;
          justify-content: center;
          margin: 23px 0 0;
          border: 0;
          border-radius: 11px;
          background: linear-gradient(105deg, #dfb332 0%, #ffdc79 100%);
          box-shadow: none;
          color: #17130b;
          font-family: Georgia, "Times New Roman", serif;
          font-size: 17px;
          font-weight: 700;
          cursor: pointer;
          transition: filter 120ms ease, transform 120ms ease;
        }
        .withdraw-reference .submit:hover:not(:disabled) {
          filter: brightness(1.05);
          background: linear-gradient(105deg, #dfb332 0%, #ffdc79 100%);
        }
        .withdraw-reference .submit:active:not(:disabled) {
          transform: translateY(1px);
        }
        .withdraw-reference .submit:disabled {
          cursor: wait;
          opacity: .72;
        }
        .withdraw-reference .instructions {
          min-height: 295px;
          margin: 44px 0 0;
          border: 0;
          border-radius: 12px;
          padding: 16px 16px 20px;
          background: #414143;
          color: #e8e6e1;
        }
        .withdraw-reference .instructions-list {
          display: block;
          margin: 0;
          padding-left: 18px;
          color: #e8e6e1;
        }
        .withdraw-reference .instructions-list li {
          margin: 0 0 16px;
          padding: 0;
          color: #e8e6e1;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(14px, 3.85vw, 16px);
          font-weight: 400;
          line-height: 1.24;
        }
        .withdraw-reference .instructions-list li::marker {
          color: #e8e6e1;
          font-weight: 400;
        }
        .withdraw-reference .instructions-list strong {
          color: #f2d370;
          font-weight: 700;
        }
        .withdraw-reference :is(button, input, a):focus-visible {
          outline: 2px solid #e3c362;
          outline-offset: 2px;
        }
        @media (max-width: 380px) {
          .withdraw-reference .withdraw-screen {
            padding-bottom: 20px;
          }
          .withdraw-reference .amount-panel {
            margin-right: 14px;
            margin-left: 14px;
          }
          .withdraw-reference .instructions {
            min-height: 300px;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .withdraw-reference .withdraw-account-button,
          .withdraw-reference .submit {
            transition: none;
          }
        }
        .withdraw-reference {
          min-height: 100dvh;
          overflow-x: clip;
          background: #fff;
          color: #333;
          font-family: Roboto, Arial, sans-serif;
        }
        .withdraw-reference .withdraw-screen {
          width: min(100%, 512px);
          min-height: 100dvh;
          margin: 0 auto;
          padding: 0 0 100px;
          overflow: visible;
          background: #fff;
        }
        .withdraw-reference .withdraw-screen::before {
          display: none;
          content: none;
        }
        .withdraw-reference .withdraw-header {
          position: sticky;
          z-index: 35;
          top: 0;
          display: flex;
          height: 53px;
          align-items: center;
          justify-content: center;
          margin: 0;
          padding: 0 10px;
          background: linear-gradient(105deg, #087a38 0%, #20b4a5 100%);
        }
        .withdraw-reference .withdraw-back {
          position: absolute;
          left: 8px;
          display: inline-flex;
          width: 82px;
          max-width: 82px;
          height: 100%;
          align-items: center;
          justify-content: flex-start;
          gap: 0;
          color: #fff;
          font: 400 15px/1 Roboto, Arial, sans-serif;
        }
        .withdraw-reference .withdraw-back svg {
          width: 25px;
          height: 25px;
          stroke-width: 1.8;
        }
        .withdraw-reference .withdraw-page-title {
          position: static;
          max-width: calc(100% - 120px);
          color: #fff;
          font: 500 21px/1.2 Roboto, Arial, sans-serif;
          transform: none;
        }
        .withdraw-reference .withdraw-balance-card {
          display: flex;
          min-height: 128px;
          flex-direction: column;
          align-items: flex-start;
          justify-content: center;
          gap: 8px;
          margin: 12px 20px 0;
          border: 0;
          border-radius: 18px;
          padding: 18px 21px;
          background: linear-gradient(105deg, #087a38 0%, #20b4a5 100%);
          box-shadow: none;
          color: #fff;
        }
        .withdraw-reference .withdraw-balance-label {
          order: 0;
          color: rgba(255, 255, 255, 0.9);
          font: 400 16px/1.2 Roboto, Arial, sans-serif;
        }
        .withdraw-reference .withdraw-balance-label img {
          display: none;
        }
        .withdraw-reference .withdraw-balance-value {
          order: 1;
          color: #fff;
          font: 700 36px/1.1 Roboto, Arial, sans-serif;
        }
        .withdraw-reference .amount-panel {
          width: auto;
          min-height: 0;
          margin: 0 20px;
          border: 0;
          border-radius: 0;
          padding: 20px 0 0;
          background: transparent;
          color: #333;
        }
        .withdraw-reference .withdraw-amount-heading,
        .withdraw-reference .amount-details {
          display: none !important;
        }
        .withdraw-reference .amount-field {
          display: flex;
          height: 78px;
          align-items: center;
          gap: 14px;
          margin: 0;
          border: 1px solid #ed8e99;
          border-radius: 12px;
          padding: 0 42px;
          background: #fff;
          box-shadow: none;
        }
        .withdraw-reference .amount-field input {
          order: 2;
          flex: 1;
          min-width: 0;
          color: #333;
          font: 400 23px/1.2 Roboto, Arial, sans-serif;
        }
        .withdraw-reference .amount-field input::placeholder {
          color: #777;
          font-weight: 400;
        }
        .withdraw-reference .amount-currency {
          order: 1;
          color: #ff5364;
          font: 700 22px/1 Roboto, Arial, sans-serif;
        }
        .withdraw-reference .withdraw-account-button {
          display: flex;
          width: 100%;
          height: auto;
          min-height: 0;
          flex-direction: column;
          gap: 10px;
          margin: 10px 0 0;
          overflow: visible;
          border: 0;
          border-radius: 0;
          padding: 0;
          background: transparent;
          box-shadow: none;
          color: #333;
          text-align: left;
          white-space: normal;
        }
        .withdraw-reference .withdraw-account-button:hover {
          transform: none;
          background: transparent;
          box-shadow: none;
        }
        .withdraw-reference .withdraw-account-entry {
          display: flex;
          width: 100%;
          min-height: 55px;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          border: 1px solid #ed8e99;
          border-radius: 10px;
          padding: 0 12px;
          background: #fff;
          font: 400 16px/1.2 Roboto, Arial, sans-serif;
        }
        .withdraw-reference .withdraw-account-entry-label {
          color: #999;
          white-space: nowrap;
        }
        .withdraw-reference .withdraw-account-entry-value {
          min-width: 0;
          overflow: hidden;
          color: #60a85b;
          text-align: left;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .withdraw-reference .submit {
          width: 100%;
          min-height: 62px;
          height: 62px;
          margin: 16px 0 0;
          border: 0;
          border-radius: 13px;
          background: #ff5364;
          box-shadow: none;
          color: #fff;
          font: 500 19px/1 Roboto, Arial, sans-serif;
        }
        .withdraw-reference .submit:hover:not(:disabled) {
          filter: brightness(1.04);
          background: #ff5364;
        }
        .withdraw-reference .instructions {
          min-height: 0;
          margin: 24px 0 0;
          border: 0;
          border-radius: 0;
          padding: 12px 0;
          background: transparent;
          color: #999;
        }
        .withdraw-reference .instructions-list {
          padding-left: 20px;
          color: #999;
        }
        .withdraw-reference .instructions-list li {
          margin-bottom: 14px;
          color: #999;
          font: 400 15px/1.45 Roboto, Arial, sans-serif;
        }
        .withdraw-reference .instructions-list li::marker,
        .withdraw-reference .instructions-list strong {
          color: #999;
        }
        .withdraw-reference :is(button, input, a):focus-visible {
          outline-color: #17845b;
        }
        @media (max-width: 380px) {
          .withdraw-reference .amount-panel {
            margin-right: 16px;
            margin-left: 16px;
          }
          .withdraw-reference .withdraw-balance-card {
            margin-right: 16px;
            margin-left: 16px;
          }
          .withdraw-reference .amount-field {
            padding-right: 24px;
            padding-left: 24px;
          }
        }
        .withdraw-reference .amount-field input {
          appearance: textfield;
          -moz-appearance: textfield;
          border: 0 !important;
          outline: 0;
        }
        .withdraw-reference .amount-field input::-webkit-inner-spin-button,
        .withdraw-reference .amount-field input::-webkit-outer-spin-button {
          margin: 0;
          -webkit-appearance: none;
        }
      `}),e.jsxs("div",{className:"withdraw-screen",children:[e.jsxs("header",{className:"withdraw-header",children:[e.jsxs(H,{href:"/account",className:"withdraw-back","data-testid":"button-back","aria-label":"Retour",children:[e.jsx(ee,{"aria-hidden":"true"}),e.jsx("span",{children:"Retour"})]}),e.jsx("h1",{className:"withdraw-page-title",children:"Retrait"})]}),e.jsxs("section",{className:"withdraw-balance-card","aria-label":"Solde actuel",children:[e.jsx("span",{className:"withdraw-balance-label",children:"Solde actuel"}),e.jsxs("strong",{className:"withdraw-balance-value","data-testid":"text-balance",children:[h==="FCFA"?"F":h," ",T(V)]})]}),e.jsxs("section",{className:"amount-panel","aria-label":"Faire un retrait",children:[e.jsxs("div",{className:"withdraw-amount-heading",children:[e.jsx("span",{children:"Montant du retrait"}),e.jsx("span",{children:"Actifs totaux"})]}),e.jsxs("label",{className:"amount-field",children:[e.jsx("span",{className:"amount-currency",children:h==="FCFA"?"F":h}),e.jsx("input",{type:"number",inputMode:"numeric",min:y,value:o,onChange:r=>x(r.target.value?Number(r.target.value):""),placeholder:"Montant du retrait","data-testid":"input-withdrawal-amount","aria-label":"Montant de retrait"})]}),e.jsx("button",{type:"button",onClick:()=>f(d.length>0?"/wallet?from=withdrawal":"/wallet?from=withdrawal&mode=form"),className:"withdraw-account-button","data-testid":"button-select-wallet","aria-label":a?`Modifier le compte de retrait ${a.accountName}, ${a.accountNumber}`:"Ajouter un compte de retrait",children:a?e.jsxs(e.Fragment,{children:[e.jsxs("span",{className:"withdraw-account-entry",children:[e.jsx("span",{className:"withdraw-account-entry-label",children:"Nom du compte :"}),e.jsx("span",{className:"withdraw-account-entry-value",children:a.accountName})]}),e.jsxs("span",{className:"withdraw-account-entry",children:[e.jsx("span",{className:"withdraw-account-entry-label",children:"Numéro :"}),e.jsx("span",{className:"withdraw-account-entry-value",children:a.accountNumber})]})]}):e.jsxs("span",{className:"withdraw-account-entry",children:[e.jsx("span",{className:"withdraw-account-entry-label",children:"Compte de retrait :"}),e.jsx("span",{className:"withdraw-account-entry-value",children:"Sélectionner"})]})}),e.jsxs("div",{className:"amount-details","aria-live":"polite",children:[e.jsxs("span",{children:["Taxe de retrait : ",C(W)," ",h]}),e.jsxs("span",{children:["Montant reçu : ",C(R)," ",h]})]}),e.jsx("button",{type:"button",onClick:U,disabled:j.isPending,className:"submit","data-testid":"button-submit-withdrawal",children:j.isPending?e.jsx(E,{className:"h-5 w-5 animate-spin"}):"Retirer maintenant"}),e.jsx("section",{className:"instructions","aria-label":"Instructions de retrait",children:e.jsxs("ol",{className:"instructions-list",children:[e.jsxs("li",{children:["Montant minimum de retrait : ",e.jsxs("strong",{children:[y.toLocaleString("fr-FR")," ",h]}),"."]}),e.jsxs("li",{children:["Frais de retrait : ",e.jsxs("strong",{children:[S," %"]}),"."]}),e.jsxs("li",{children:["Les retraits sont disponibles de"," ",e.jsxs("strong",{children:[String(k).padStart(2,"0"),"h00 à"," ",String(A).padStart(2,"0"),"h00"]})," ","selon l’heure du Tchad."]}),c?.disableSundayWithdrawals&&e.jsx("li",{children:"Les banques ne traitent pas les retraits le dimanche."}),e.jsxs("li",{children:["Vous pouvez effectuer jusqu’à ",e.jsxs("strong",{children:[G," demande(s) par jour"]}),"."]}),e.jsx("li",{children:"Vous devez disposer d’au moins un produit à gains quotidiens actif pour effectuer un retrait."})]})})]})]}),e.jsx(de,{open:b,onOpenChange:g,onAssociate:()=>{g(!1),f("/wallet?from=withdrawal&mode=form")}})]})}export{ue as default};
