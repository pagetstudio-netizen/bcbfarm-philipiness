function r(i){const e=i?.trim()||"Produit",t=e.match(/^(VIP[1-8])\s*[—–-]\s*(Revenu des œufs \([A-H]\))$/i);return t?{title:t[1].toUpperCase(),subtitle:t[2]}:{title:e,subtitle:""}}export{r as g};
