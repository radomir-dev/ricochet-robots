(function(){var e=Object.defineProperty,t=(e,t,n)=>()=>{if(n)throw n[0];try{return e&&(t=e(e=0)),t}catch(e){throw n=[e],e}},n=(t,n)=>{let r=Object.setPrototypeOf({},null);for(var i in t)e(r,i,{get:t[i],enumerable:!0});return n&1||e(r,Symbol.toStringTag,{value:`Module`}),n&2?r:Object.preventExtensions(r)};let r=[`red`,`green`,`yellow`,`blue`,`black`];function i(e){let t=h(e,`puzzle`),n=p(t.width,`width`,1,16),r=p(t.height,`height`,1,16),i={id:m(t.id,`id`),width:n,height:r,hWalls:s(c(t.hWalls,`hWalls`,r+1,n),r,n),vWalls:s(c(t.vWalls,`vWalls`,n+1,r),n,r),robots:l(t.robots,n,r),target:u(t.target,n,r),mirrors:d(t.mirrors,n,r),expected:t.expected===void 0?void 0:p(t.expected,`expected`,0,500)};if(i.target.robot!==null&&!i.robots[i.target.robot])throw Error(`target.robot: "${i.target.robot}" is not on the board`);for(let[e,t]of Object.entries(i.robots))if(i.mirrors.some(e=>a(e.cell,t)))throw Error(`robots.${e}: starts on a mirror at (${t.x}, ${t.y})`);return i}function a(e,t){return e.x===t.x&&e.y===t.y}function o(e){return(1<<e)-1}function s(e,t,n){return e[0]|=o(n),e[t]|=o(n),e}function c(e,t,n,r){if(!Array.isArray(e))throw Error(`${t}: expected ${n} rows`);if(e.length!==n)throw Error(`${t}: expected ${n} rows, got ${e.length}`);return e.map((e,n)=>{let i=typeof e==`string`?Number(e):e;if(typeof i!=`number`||!Number.isInteger(i)||i<0)throw Error(`${t}[${n}]: expected a non-negative integer`);if((i&~o(r))!==0)throw Error(`${t}[${n}]: only ${r} bits fit this board`);return i})}function l(e,t,n){let r=h(e,`robots`),i={},a=/* @__PURE__ */ new Set;for(let[e,o]of Object.entries(r)){if(!g(e))throw Error(`robots.${e}: unknown robot`);let r=f(o,`robots.${e}`,t,n),s=`${r.x},${r.y}`;if(a.has(s))throw Error(`robots.${e}: another robot already stands on (${s})`);a.add(s),i[e]=r}if(a.size===0)throw Error(`robots: at least one robot is required`);return i}function u(e,t,n){let r=h(e,`target`),i=r.robot;if(i!==null&&!g(i))throw Error(`target.robot: expected a robot or null`);return{robot:i,cell:f(r.cell,`target.cell`,t,n)}}function d(e,t,n){if(e===void 0)return[];if(!Array.isArray(e))throw Error(`mirrors: expected an array`);let r=e.map((e,r)=>{let i=`mirrors[${r}]`,a=h(e,i),o=a.robot??null;if(o!==null&&!g(o))throw Error(`${i}.robot: expected a robot or null`);if(a.lean!==`left`&&a.lean!==`right`)throw Error(`${i}.lean: expected "left" or "right"`);let s=a.lean;return{cell:f(a.cell,`${i}.cell`,t,n),lean:s,robot:o}});for(let e=0;e<r.length;e++)for(let t=e+1;t<r.length;t++)if(a(r[e].cell,r[t].cell))throw Error(`mirrors[${t}]: duplicate of mirrors[${e}]`);return r}function f(e,t,n,r){if(typeof e==`object`&&e&&`x`in e&&`y`in e){let i=e;return{x:p(i.x,`${t}.x`,0,n-1),y:p(i.y,`${t}.y`,0,r-1)}}if(!Array.isArray(e)||e.length!==2)throw Error(`${t}: expected [x, y]`);return{x:p(e[0],`${t}[0]`,0,n-1),y:p(e[1],`${t}[1]`,0,r-1)}}function p(e,t,n,r){if(typeof e!=`number`||!Number.isInteger(e)||e<n||e>r)throw Error(`${t}: expected an integer in [${n}, ${r}]`);return e}function m(e,t){if(typeof e!=`string`||e.length===0)throw Error(`${t}: expected a non-empty string`);return e}function h(e,t){if(typeof e!=`object`||!e||Array.isArray(e))throw Error(`${t}: expected an object`);return e}function g(e){return r.includes(e)}let ee={N:{x:0,y:-1},E:{x:1,y:0},S:{x:0,y:1},W:{x:-1,y:0}},te={N:{left:`W`,right:`E`},E:{left:`S`,right:`N`},S:{left:`E`,right:`W`},W:{left:`N`,right:`S`}};function ne(e,t,n){switch(n){case`N`:return!!(e.hWalls[t.y]&1<<t.x);case`S`:return!!(e.hWalls[t.y+1]&1<<t.x);case`W`:return!!(e.vWalls[t.x]&1<<t.y);case`E`:return!!(e.vWalls[t.x+1]&1<<t.y)}}function _(e,t){return e.mirrors.find(e=>e.cell.x===t.x&&e.cell.y===t.y)}function re(e,t,n=null){for(let i of r){if(i===n)continue;let r=e[i];if(r&&r.x===t.x&&r.y===t.y)return i}return null}function ie(e,t,n){if(ne(e,t,n))return null;let r={x:t.x+ee[n].x,y:t.y+ee[n].y};return r.x<0||r.y<0||r.x>=e.width||r.y>=e.height?null:r}function ae(e,t,n,r){let i=t[n];if(!i)return[];let a=i,o=r,s=/* @__PURE__ */ new Set,c=[];for(;;){let r=`${a.x},${a.y},${o}`;if(s.has(r))return[];s.add(r);let i=ie(e,a,o);if(!i||re(t,i,n))break;let l=_(e,i);l&&oe(l,n)&&(o=te[o][l.lean]),a=i,c.push(a)}return a.x===i.x&&a.y===i.y||_(e,a)?[]:c}function oe(e,t){return e.robot===null||e.robot!==t}Math.random()*360;let v=e=>`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${e}</svg>`;v(`<rect x="5" y="5" width="14" height="14" rx="1" />`),v(`<rect x="4" y="4" width="3" height="16" rx="1" /><path d="M18 4 9 12l9 8z" />`),v(`<path d="M8 4 19 12 8 20z" />`),v(`<rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" />`),v(`<path d="M6 4 15 12 6 20z" /><rect x="17" y="4" width="3" height="16" rx="1" />`);let se=[`black`,`red`,`green`,`yellow`,`blue`];function ce(e,t){let n={...e.robots},r=[];for(let i of t){let t=i.robot,a=n[t];if(!a)break;let o=ae(e,n,t,i.dir);if(o.length===0)break;let s=o[o.length-1],c=[a,...o];n={...n,[t]:s},r.push({robot:se.indexOf(t),direction:i.dir,robots:Object.fromEntries(Object.entries(n).filter(([,e])=>e!=null)),path:c})}return r}function le(e,t,n){let r=me(e,t,n);return r?ue(r,t,n):null}function ue(e,t,n){let{threshold:r,darkMean:i,brightMean:a}=Te(e),o=fe(t/n);if(o&&ye(e,t,n)>.45)return b(t,n);let s=be(e,t,n,r);if(!s)return de(o,t,n);let c=we(s.pixels,t);return pe(c,o,t,n,i,a)?b(t,n):{...c,tight:!1,mask:s.mask}}function de(e,t,n){return e?b(t,n):null}function fe(e){return e>=.78&&e<=1.28}function pe(e,t,n,r,i,a){return t?(e.x1-e.x0)*(e.y1-e.y0)<n*r*.55&&i>a*.4:!1}function y(e,t,n,r,i,a){let o=[];for(let s=Math.max(0,i);s<a;s++)for(let i=Math.max(0,n);i<r;i++)o.push(e[s*t+i]);if(!o.length)return 0;let s=o.toSorted((e,t)=>e-t);return s[s.length>>1]}function b(e,t){return{x0:0,x1:e-1,y0:0,y1:t-1,tight:!0,mask:new Uint8Array(e*t).fill(1)}}function me(e,t,n){let{gx:r,gy:i}=he(e,t),a=Math.max(4,Math.round(Math.min(t,n)/28));return ge(x(r,t,n,a),x(i,t,n,a))}function he(e,t){let n=new Float32Array(e.length),r=new Float32Array(e.length);for(let i=0;i<e.length;i++){let a=i%t;n[i]=a>0?Math.abs(e[i]-e[i-1]):0,r[i]=i>=t?Math.abs(e[i]-e[i-t]):0}return{gx:n,gy:r}}function ge(e,t){let n=new Float32Array(e.length),r=0;for(let i=0;i<n.length;i++)n[i]=Math.sqrt(e[i]*t[i]),r=Math.max(r,n[i]);if(r<4)return null;let i=new Uint8Array(n.length);for(let e=0;e<n.length;e++)i[e]=Math.min(255,Math.round(n[e]*255/r));return i}function x(e,t,n,r){let i=2*r+1;return ve(_e(e,t,n,r,i),t,n,r,i)}function _e(e,t,n,r,i){let a=new Float32Array(e.length);for(let o=0;o<n;o++){let n=o*t,s=e[n]*(r+1);for(let i=1;i<=r;i++)s+=e[n+Math.min(t-1,i)];for(let o=0;o<t;o++)a[n+o]=s/i,s+=e[n+Math.min(t-1,o+r+1)]-e[n+Math.max(0,o-r)]}return a}function ve(e,t,n,r,i){let a=new Float32Array(e.length);for(let o=0;o<t;o++){let s=e[o]*(r+1);for(let i=1;i<=r;i++)s+=e[Math.min(n-1,i)*t+o];for(let c=0;c<n;c++)a[c*t+o]=s/i,s+=e[Math.min(n-1,c+r+1)*t+o]-e[Math.max(0,c-r)*t+o]}return a}function ye(e,t,n){let r=Math.max(2,Math.floor(n/20)),i=Math.max(2,Math.floor(t/20)),a=y(e,t,t>>2,t*3>>2,n>>2,n*3>>2);if(a<=0)return 0;let o=[y(e,t,0,t,0,r),y(e,t,0,t,n-r,n),y(e,t,0,i,0,n),y(e,t,t-i,t,0,n)];return Math.min(...o)/a}function be(e,t,n,r){let i=xe(e,t,n,r).reduce((e,t)=>t.length>e.length?t:e,[]);if(i.length<t*n*.1)return null;let a=new Uint8Array(e.length);for(let e of i)a[e]=1;return{pixels:i,mask:a}}function xe(e,t,n,r){let i=new Uint8Array(e.length),a=[];for(let o=0;o<e.length;o++)i[o]===0&&e[o]>r&&a.push(Se(o,e,i,t,n,r));return a}function Se(e,t,n,r,i,a){let o={energy:t,visited:n,stack:[e],threshold:a,width:r,height:i},s=[];for(n[e]=1;o.stack.length;){let e=o.stack.pop();s.push(e),Ce(o,e)}return s}function Ce(e,t){let n=t%e.width,r=(t-n)/e.width;S(e,n>0?t-1:-1),S(e,n<e.width-1?t+1:-1),S(e,r>0?t-e.width:-1),S(e,r<e.height-1?t+e.width:-1)}function S(e,t){t<0||e.visited[t]||e.energy[t]<=e.threshold||(e.visited[t]=1,e.stack.push(t))}function we(e,t){let n=e.map(e=>e%t).toSorted((e,t)=>e-t),r=e.map(e=>Math.floor(e/t)).toSorted((e,t)=>e-t),i=Math.floor(n.length*.02),a=Math.min(n.length-1,Math.floor(n.length*.98));return{x0:n[i],x1:n[a],y0:r[i],y1:r[a]}}function Te(e){let t=Ee(e),n=e.length,r=De(t),i=0,a=0,o={threshold:0,darkMean:0,brightMean:1,variance:-1};for(let e=0;e<256;e++){i+=t[e],a+=e*t[e];let s=Oe(i,a,n,r);s&&s.variance>o.variance&&(o={threshold:e,...s})}return{threshold:o.threshold,darkMean:o.darkMean,brightMean:o.brightMean}}function Ee(e){let t=/* @__PURE__ */ new Uint32Array(256);for(let n of e)t[n]++;return t}function De(e){let t=0;for(let n=0;n<256;n++)t+=n*e[n];return t}function Oe(e,t,n,r){let i=n-e;if(e===0||i===0)return null;let a=t/e,o=(r-t)/i;return{variance:e*i*(a-o)**2,darkMean:a,brightMean:o}}function ke(e,t){if(e.length<4)return null;let n=e.map(e=>t?e.y:e.x),r=e.map(e=>t?e.x:e.y),i=Math.max(1,Math.floor(e.length/18)),a=[];for(let t=0;t<e.length;t+=i)for(let o=t+i;o<e.length;o+=i){let i=n[o]-n[t];if(Math.abs(i)<10)continue;let s=(r[o]-r[t])/i;if(Math.abs(s)>.35)continue;let c=r[t]-s*n[t],l=[];for(let t=0;t<e.length;t++)Math.abs(r[t]-(s*n[t]+c))<=2&&l.push(t);l.length>a.length&&(a=l)}return a.length<4?null:Ae(a.map(e=>n[e]),a.map(e=>r[e]))}function Ae(e,t){let n=e.length,r=0,i=0,a=0,o=0;for(let s=0;s<n;s++)r+=e[s],i+=t[s],a+=e[s]*e[s],o+=e[s]*t[s];let s=n*a-r*r,c=Math.abs(s)<1e-9?0:(n*o-r*i)/s;return{m:c,c:(i-c*r)/n}}function C(e,t){let n=1-e.m*t.m;if(Math.abs(n)<1e-6)return null;let r=(e.m*t.c+e.c)/n;return{x:t.m*r+t.c,y:r}}function je(e){let t=0;return e.forEach((n,r)=>{let i=e[(r+1)%e.length];t+=n.x*i.y-i.x*n.y}),Math.abs(t)/2}let Me={fraction:.65,count:2},Ne={fraction:.75,count:1};function Pe(e){let t=[Me,Ne].map(t=>Ie(e,t)).filter(e=>e!==null),[n,r]=t;return r&&!Fe(n,r,e.width*.01)?t:t.slice(0,1)}function Fe(e,t,n){return e.every((e,r)=>Math.abs(e.x-t[r].x)<=n&&Math.abs(e.y-t[r].y)<=n)}function Ie(e,t){let n=Math.min(1,320/Math.max(e.width,e.height)),r=Math.max(1,Math.round(e.width*n)),i=Math.max(1,Math.round(e.height*n));if(r<24||i<24)return null;let a=Le(e,r,i),o=le(a,r,i);if(!o)return null;let s=Re(a,o,r,i,t);if(!s)return null;let c=s.map(({x:t,y:r})=>({x:Ue(t/n,0,e.width),y:Ue(r/n,0,e.height)}));return je(c)>=e.width*e.height*.2?c:null}function Le(e,t,n){let r=new Float32Array(t*n),i=e.width/t,a=e.height/n;for(let o=0;o<n;o++){let n=Math.min(e.height-1,Math.floor((o+.5)*a))*e.width;for(let a=0;a<t;a++){let s=(n+Math.min(e.width-1,Math.floor((a+.5)*i)))*4;r[o*t+a]=.299*e.data[s]+.587*e.data[s+1]+.114*e.data[s+2]}}return r}function Re(e,t,n,r,i){let a=t.x1-t.x0,o=t.y1-t.y0,s=Math.round(t.tight?Math.max(5,.05*Math.min(a,o)):Math.max(12,.12*Math.min(a,o))),c={...i,reach:Math.max(8,Math.round(.06*Math.min(a,o)))},l=y(e,n,Math.round(t.x0+.15*a),Math.round(t.x1-.15*a),Math.round(t.y0+.15*o),Math.round(t.y1-.15*o)),u={top:w(e,t,n,r,`top`,s,l,c),bottom:w(e,t,n,r,`bottom`,s,l,c),left:w(e,t,n,r,`left`,s,l,c),right:w(e,t,n,r,`right`,s,l,c)};if(Object.values(u).filter(Boolean).length<2)return null;let d=u.top??(t.y0<8?{m:0,c:0}:null),f=u.bottom??(t.y1>r-9?{m:0,c:r-1}:null),p=u.left??(t.x0<8?{m:0,c:0}:null),m=u.right??(t.x1>n-9?{m:0,c:n-1}:null);if(!d||!f||!p||!m)return null;let h=[C(d,p),C(d,m),C(f,m),C(f,p)];return h.every(e=>e!==null)?h:null}function w(e,t,n,r,i,a,o,s){let c=[];for(let l=0;l<48;l++){let u=ze(e,t,n,r,i,.08+.84*l/47,a,o,s);u&&c.push(u)}return ke(c,i===`left`||i===`right`)}function ze(e,t,n,r,i,a,o,s,c){let l=i===`top`||i===`bottom`,u=Math.round(l?t.x0+a*(t.x1-t.x0):t.y0+a*(t.y1-t.y0)),d=l?r:n,f=He(t.mask,n,r,u,i);if(f<0)return null;let p=(e,t)=>l?e[t*n+u]:e[u*n+t],m={gray:t=>p(e,t),inMask:e=>p(t.mask,e),limit:d,step:i===`top`||i===`left`?1:-1,interior:s,band:c},h=Math.max(0,f-o),g=Math.min(d-1,f+o);for(let e=m.step>0?h:g;m.step>0?e<=g:e>=h;e+=m.step)if(Be(m,e))return l?{x:u,y:e}:{x:e,y:u};return null}function Be(e,t){let{step:n,limit:r,interior:i}=e,a=t+n*7;if(t+n*2<0||t+n*2>=r||a<0||a>=r||e.gray(t)>=i*.65)return!1;let o=t+n*5;if(o>=0&&o<r&&!e.inMask(o))return!1;let s=0;for(let r=2;r<=7;r++)s+=e.gray(t+n*r);return s/6>i*.8&&!Ve(e,t)}function Ve(e,t){let n=0;for(let r=5;r<=e.band.reach;r++){let i=t+e.step*r;if(i<0||i>=e.limit)break;e.gray(i)<e.interior*e.band.fraction&&n++}return n>=e.band.count}function He(e,t,n,r,i){let a=i===`top`||i===`bottom`,o=a?n:t,s=-1,c=-1,l=0;for(let n=0;n<o;n++)(a?e[n*t+r]:e[r*t+n])&&(s<0&&(s=n),c=n,l++);return l<10?-1:i===`top`||i===`left`?s:c}function Ue(e,t,n){return Math.min(Math.max(e,t),n)}let T=[`red`,`yellow`,`green`,`blue`,`black`],We=[`red`,`yellow`,`green`,`blue`];function Ge(){return{hWalls:/* @__PURE__ */ new Uint16Array(17),vWalls:/* @__PURE__ */ new Uint16Array(17),robots:{red:null,yellow:null,green:null,blue:null,black:null}}}function E(e,t,n){switch(n){case 0:return!!(e.hWalls[t.y]&1<<t.x);case 1:return!!(e.vWalls[t.x+1]&1<<t.y);case 2:return!!(e.hWalls[t.y+1]&1<<t.x);case 3:return!!(e.vWalls[t.x]&1<<t.y)}}function Ke(e,t,n){switch(n){case 0:e.hWalls[t.y]|=1<<t.x;return;case 1:e.vWalls[t.x+1]|=1<<t.y;return;case 2:e.hWalls[t.y+1]|=1<<t.x;return;case 3:e.vWalls[t.x]|=1<<t.y;return}}function D(e,t,n){let r=Math.max(e,t,n)/255,i=r-Math.min(e,t,n)/255;return{h:i===0?0:qe(e,t,n,i,r),s:r===0?0:i/r,v:r}}function qe(e,t,n,r,i){return i===e/255?((t-n)/255/r+6)%6*60:i===t/255?((n-e)/255/r+2)*60:((e-t)/255/r+4)*60}function Je(e){let t=k(e),n=e.width/16;return{x:(t.x0+t.span/2)/n-8,y:(t.y0+t.span/2)/n-8}}function Ye(e){let t=Xe(e),n=k(e),r=Ze(t,e.width,n),i=Math.max(8,Math.round(e.width/16*.34));return Qe(t,e.width,e.height,r.x,r.y,i)}function O(e,t){return e.length?(e.sort((e,t)=>e-t),e[Math.min(e.length-1,Math.floor(e.length*t))]):0}function Xe(e){let t=[],n=[],r=[];for(let i=0;i<e.height;i+=4)for(let a=0;a<e.width;a+=4){let o=(i*e.width+a)*4;t.push(e.data[o]),n.push(e.data[o+1]),r.push(e.data[o+2])}let i=225/Math.max(30,O(t,.8)),a=225/Math.max(30,O(n,.8)),o=225/Math.max(30,O(r,.8)),s=new Float32Array(e.width*e.height*3);for(let t=0,n=0;t<e.data.length;t+=4,n+=3)s[n]=Math.min(255,e.data[t]*i),s[n+1]=Math.min(255,e.data[t+1]*a),s[n+2]=Math.min(255,e.data[t+2]*o);return s}function k(e){let t=e.width,n=Math.round(t/16*1.8),r=t+1,i=new Float64Array(r*r);for(let n=0;n<t;n++){let a=0;for(let o=0;o<t;o++){let s=(n*t+o)*4;a+=.299*e.data[s]+.587*e.data[s+1]+.114*e.data[s+2],i[(n+1)*r+(o+1)]=i[n*r+(o+1)]+a}}let a=Math.round(t*.3),o=Math.round(t*.7)-n,s=1/0,c=Math.round((t-n)/2),l=c;for(let e=a;e<=o;e++)for(let t=a;t<=o;t++){let a=i[(e+n)*r+(t+n)]-i[e*r+(t+n)]-i[(e+n)*r+t]+i[e*r+t];a<s&&(s=a,c=t,l=e)}return{x0:c,y0:l,span:n}}function Ze(e,t,n){let{x0:r,y0:i,span:a}=n,o=new Float32Array(a*a);for(let n=0;n<a;n++)for(let s=0;s<a;s++){let c=((i+n)*t+(r+s))*3,{s:l,v:u}=D(e[c],e[c+1],e[c+2]),d=0;l>.24&&u>.18&&(d+=l*2),u>.65&&l<.28&&(d+=1.2),o[n*a+s]=d}let s=Math.max(8,Math.round(t/16*.28)),c=Math.round(a*.22),l=-1,u=a>>1,d=a>>1;for(let e=c;e<a-c;e+=2)for(let t=c;t<a-c;t+=2){if(e-s<0||e+s>=a||t-s<0||t+s>=a)continue;let n=0;for(let r=-s;r<=s;r++)for(let i=-s;i<=s;i++)i*i+r*r<=s*s&&(n+=o[(e+r)*a+(t+i)]);n>l&&(l=n,u=t,d=e)}let f=Math.round(t/16*.3);for(let e=0;e<2;e++){let e=0,t=0,n=0;for(let r=-f;r<=f;r++)for(let i=-f;i<=f;i++){let s=u+i,c=d+r;if(s<0||c<0||s>=a||c>=a||i*i+r*r>f*f)continue;let l=o[c*a+s];e+=i*l,t+=r*l,n+=l}n>.001&&(u=Math.round(u+e/n),d=Math.round(d+t/n))}return{x:r+u,y:i+d}}function Qe(e,t,n,r,i,a){let o=a*2+1,s=new Float32Array(o*o),c=new Float32Array(o*o),l=new Float32Array(o*o),u=Math.min(t-a-1,Math.max(a,r)),d=Math.min(n-a-1,Math.max(a,i)),f=0,p=0;for(let n=-a;n<=a;n++)for(let r=-a;r<=a;r++){let i=((d+n)*t+(u+r))*3,m=D(e[i],e[i+1],e[i+2]),h=(n+a)*o+(r+a);s[h]=m.h,c[h]=m.s,l[h]=m.v,r*r+n*n>(a*.9)**2||(p++,(m.s>.24&&m.v>.18||m.v>.65&&m.s<.28)&&f++)}return{size:o,radius:a,cx:u,cy:d,mass:f/Math.max(1,p),h:s,s:c,v:l}}function $e(e){let t=Ye(e);if(t.mass<.15)return null;let n=et(t,e.width),r=tt(t);return r===`vortex`?{color:`vortex`,shape:`vortex`,cell:{x:7,y:7}}:{color:r,shape:st(t),cell:n}}function et(e,t){let n=t/16;return{x:A(Math.floor(e.cx/n)),y:A(Math.floor(e.cy/n))}}function A(e){return Math.min(15,Math.max(0,e))}function tt(e){let{bins:t,total:n,white:r}=nt(e),i=Object.entries(t).toSorted((e,t)=>t[1]-e[1]);return ot(i,r/Math.max(1,n))?`vortex`:We.includes(i[0][0])?i[0][0]:`red`}function nt(e){let t={red:0,yellow:0,green:0,blue:0},n=0,r=0;for(let{idx:i}of N(e.radius,e.size)){let{h:a,s:o,v:s}=rt(e,i);n++,it(o,s)&&r++;let c=at(a,o,s);c&&(t[c]+=o)}return{bins:t,total:n,white:r}}function rt(e,t){return{h:e.h[t],s:e.s[t],v:e.v[t]}}function it(e,t){return t>.65&&e<.25}function at(e,t,n){return t<=.24||n<=.18?null:e>=335||e<24?`red`:e<60?`yellow`:e<170?`green`:e<275?`blue`:null}function ot(e,t){let[n,r,i]=e,a=r[1]>n[1]*.26&&t<.08,o=i[1]>n[1]*.1&&t<.12;return a||o}function st(e){let t=lt(e,O(ct(e),.25)),n=pt(t.fg,e.radius,e.size),r={radius:e.radius,size:e.size,...n},i=mt(t,r),a=bt(t.wh,e.size,e.radius,r.ox,r.oy);return yt({...vt(i),cw:a})}function ct(e){let{radius:t,size:n}=e;return N(t,n).filter(({dx:e,dy:n})=>{let r=Math.hypot(e,n);return r>=t*.75&&r<=t}).map(({idx:t})=>e.v[t])}function lt(e,t){let{radius:n,size:r}=e,i=Math.max(.55,t+.3),a=N(n,r);return{fg:j(a,r,({idx:n})=>ut(e.s[n],e.v[n],t)),wh:j(a,r,({idx:t})=>dt(e.s[t],e.v[t],i)),col:j(a,r,({idx:t})=>ft(e.s[t],e.v[t]))}}function j(e,t,n){let r=new Uint8Array(t*t);for(let t of e)n(t)&&(r[t.idx]=1);return r}function ut(e,t,n){return t>n+.16||e>.24&&t>n+.08}function dt(e,t,n){return t>n&&e<.28}function ft(e,t){return e>.24&&t>.16}function pt(e,t,n){let r=(t*.85)**2,i=0,a=0,o=0;for(let{dx:s,dy:c,idx:l}of N(t,n))!e[l]||s*s+c*c>r||(i+=s,a+=c,o++);return o<=10?{ox:0,oy:0}:{ox:i/o,oy:a/o}}function mt(e,t){let n=/* @__PURE__ */ new Float32Array(72),r=/* @__PURE__ */ new Float32Array(72),i=/* @__PURE__ */ new Float32Array(72),a=Math.max(2,Math.round(t.radius*.22)),o=Math.round(t.radius*.72);for(let s=0;s<72;s++){let c=s*Math.PI*2/72,l=ht(e,t,Math.cos(c),Math.sin(c),a,o);n[s]=l.furthest,r[s]=l.white,i[s]=l.colour}return{rMax:n,whAng:r,colAng:i}}function ht(e,t,n,r,i,a){let o=0,s=0,c=0;for(let l=2;l<t.radius;l++){let u=gt(e,t,l,n,r,i,a);o=Math.max(o,u.furthest),s+=u.white,c+=u.colour}return{furthest:o,white:s,colour:c}}function gt(e,{radius:t,size:n,ox:r,oy:i},a,o,s,c,l){let u=Math.round(t+r+a*o),d=Math.round(t+i+a*s);if(!_t(u,d,n))return{furthest:0,white:0,colour:0};let f=d*n+u,p=a>=c&&a<=l;return{furthest:e.fg[f]?a:0,white:p?e.wh[f]:0,colour:p?e.col[f]:0}}function _t(e,t,n){return e>=0&&t>=0&&e<n&&t<n}function vt({rMax:e,whAng:t,colAng:n}){let r=new Float32Array(e.length),i=0,a=0,o=0;for(let s=0;s<e.length;s++)i+=e[s],r[s]=t[s]-n[s],a+=t[s]+n[s],o+=t[s];return{k3r:M(e,3)/(i+1e-6),k4r:M(e,4)/(i+1e-6),k1d:M(r,1)/(a+1e-6),k4w:M(t,4)/(o+1e-6)}}function yt({k3r:e,k4r:t,k1d:n,k4w:r,cw:i}){return e>=.07?`triangle`:i>=.45?r>=.14&&t<.035?`star`:`planet`:n>=.2?`moon`:e>t?`triangle`:`planet`}function M(e,t){let n=0,r=0;for(let i=0;i<e.length;i++){let a=2*Math.PI*t*i/e.length;n+=e[i]*Math.cos(a),r-=e[i]*Math.sin(a)}return Math.hypot(n,r)}function bt(e,t,n,r,i){let a=(n*.26)**2,o=0,s=0;for(let{dx:c,dy:l,idx:u}of N(n,t))(c-r)**2+(l-i)**2>a||(o+=e[u],s++);return s>0?o/s:0}function xt(e,t,n){let r=[];for(let i=-t;i<=t;i++)i*i+e*e<=t*t&&r.push({dx:i,dy:e,idx:(e+t)*n+(i+t)});return r}function N(e,t){let n=[];for(let r=-e;r<=e;r++)n.push(...xt(r,e,t));return n}let P={"red-0":{targets:[{colour:`red`,shape:`triangle`,x:3,y:4},{colour:`yellow`,shape:`square`,x:5,y:6},{colour:`green`,shape:`circle`,x:2,y:4},{colour:`blue`,shape:`hex`,x:6,y:2}]},"red-1":{targets:[{colour:`red`,shape:`triangle`,x:1,y:3},{colour:`yellow`,shape:`square`,x:5,y:5},{colour:`green`,shape:`circle`,x:4,y:1},{colour:`blue`,shape:`hex`,x:3,y:6}]},"red-2":{targets:[{colour:`red`,shape:`triangle`,x:1,y:1},{colour:`yellow`,shape:`square`,x:7,y:5},{colour:`green`,shape:`circle`,x:6,y:2},{colour:`blue`,shape:`hex`,x:2,y:4}]},"red-3":{targets:[{colour:`red`,shape:`triangle`,x:7,y:5},{colour:`yellow`,shape:`square`,x:1,y:6},{colour:`green`,shape:`circle`,x:2,y:4},{colour:`blue`,shape:`hex`,x:5,y:2}]},"green-0":{targets:[{colour:`red`,shape:`circle`,x:1,y:3},{colour:`yellow`,shape:`hex`,x:6,y:4},{colour:`green`,shape:`triangle`,x:2,y:6},{colour:`blue`,shape:`square`,x:3,y:6}]},"green-1":{targets:[{colour:`red`,shape:`circle`,x:1,y:4},{colour:`yellow`,shape:`hex`,x:6,y:3},{colour:`green`,shape:`triangle`,x:3,y:1},{colour:`blue`,shape:`square`,x:4,y:6}]},"green-2":{targets:[{colour:`red`,shape:`circle`,x:3,y:6},{colour:`yellow`,shape:`hex`,x:6,y:1},{colour:`green`,shape:`triangle`,x:1,y:2},{colour:`blue`,shape:`square`,x:6,y:5}]},"green-3":{targets:[{colour:`red`,shape:`circle`,x:4,y:1},{colour:`yellow`,shape:`hex`,x:6,y:3},{colour:`green`,shape:`triangle`,x:1,y:2},{colour:`blue`,shape:`square`,x:3,y:6}]},"blue-0":{targets:[{colour:`red`,shape:`square`,x:1,y:5},{colour:`yellow`,shape:`circle`,x:6,y:2},{colour:`green`,shape:`hex`,x:5,y:2},{colour:`blue`,shape:`triangle`,x:4,y:7}]},"blue-1":{targets:[{colour:`red`,shape:`square`,x:2,y:4},{colour:`yellow`,shape:`circle`,x:3,y:2},{colour:`green`,shape:`hex`,x:4,y:5},{colour:`blue`,shape:`triangle`,x:5,y:3}]},"blue-2":{targets:[{colour:`red`,shape:`square`,x:4,y:5},{colour:`yellow`,shape:`circle`,x:2,y:1},{colour:`green`,shape:`hex`,x:1,y:6},{colour:`blue`,shape:`triangle`,x:6,y:3}]},"blue-3":{targets:[{colour:`red`,shape:`square`,x:1,y:2},{colour:`yellow`,shape:`circle`,x:6,y:4},{colour:`green`,shape:`hex`,x:5,y:1},{colour:`blue`,shape:`triangle`,x:2,y:6}]},"yellow-0":{targets:[{colour:`red`,shape:`hex`,x:1,y:5},{colour:`yellow`,shape:`triangle`,x:6,y:2},{colour:`green`,shape:`square`,x:3,y:3},{colour:`blue`,shape:`circle`,x:2,y:3}],vortex:{x:5,y:7}},"yellow-1":{targets:[{colour:`red`,shape:`hex`,x:3,y:4},{colour:`yellow`,shape:`triangle`,x:1,y:6},{colour:`green`,shape:`square`,x:6,y:5},{colour:`blue`,shape:`circle`,x:5,y:1}],vortex:{x:7,y:2}},"yellow-2":{targets:[{colour:`red`,shape:`hex`,x:2,y:1},{colour:`yellow`,shape:`triangle`,x:6,y:4},{colour:`green`,shape:`square`,x:1,y:3},{colour:`blue`,shape:`circle`,x:5,y:6}],vortex:{x:3,y:7}},"yellow-3":{targets:[{colour:`red`,shape:`hex`,x:2,y:5},{colour:`yellow`,shape:`triangle`,x:1,y:3},{colour:`green`,shape:`square`,x:5,y:4},{colour:`blue`,shape:`circle`,x:6,y:1}],vortex:{x:7,y:5}}},F=[{id:`red-0`,color:`red`,variant:0,v:[8,0,2,0,32,0,8,3],h:[32,0,16,8,0,4,32,3],mirrors:[{x:4,y:1,left:!0,color:`blue`},{x:6,y:3,left:!0,color:`yellow`}]},{id:`red-1`,color:`red`,variant:1,v:[64,8,0,128,0,8,16,3],h:[4,16,0,2,128,8,0,3],mirrors:[]},{id:`red-2`,color:`red`,variant:2,v:[16,128,2,0,32,2,0,3],h:[4,64,8,0,0,0,64,11],mirrors:[]},{id:`red-3`,color:`red`,variant:3,v:[16,0,4,0,32,2,128,3],h:[8,4,16,0,0,32,0,7],mirrors:[]},{id:`green-0`,color:`green`,variant:0,v:[4,0,0,128,2,0,32,3],h:[4,32,4,2,0,0,8,3],mirrors:[{x:4,y:1,left:!1,color:`green`},{x:5,y:7,left:!0,color:`yellow`}]},{id:`green-1`,color:`green`,variant:1,v:[64,32,0,2,128,0,8,3],h:[2,8,0,128,4,0,16,3],mirrors:[]},{id:`green-2`,color:`green`,variant:2,v:[8,2,128,0,0,2,32,3],h:[4,64,0,2,0,0,72,3],mirrors:[]},{id:`green-3`,color:`green`,variant:3,v:[64,16,64,2,0,0,32,3],h:[4,64,0,2,128,0,16,3],mirrors:[]},{id:`yellow-0`,color:`yellow`,variant:0,v:[8,0,4,32,0,64,0,7],h:[2,4,32,16,0,1,64,3],mirrors:[{x:2,y:1,left:!0,color:`red`},{x:3,y:6,left:!0,color:`green`}]},{id:`yellow-1`,color:`yellow`,variant:1,v:[32,8,1,0,16,4,64,3],h:[16,4,0,8,0,64,8,35],mirrors:[]},{id:`yellow-2`,color:`yellow`,variant:2,v:[8,32,0,128,4,0,4,19],h:[8,16,64,1,0,4,16,3],mirrors:[]},{id:`yellow-3`,color:`yellow`,variant:3,v:[16,4,0,64,8,33,0,3],h:[2,32,4,0,0,16,64,7],mirrors:[]},{id:`blue-0`,color:`blue`,variant:0,v:[32,0,4,0,0,128,0,11],h:[2,4,0,0,2,32,64,3],mirrors:[{x:2,y:1,left:!1,color:`blue`},{x:7,y:4,left:!0,color:`red`}]},{id:`blue-1`,color:`blue`,variant:1,v:[4,0,32,8,32,8,0,3],h:[16,0,16,64,4,16,0,3],mirrors:[]},{id:`blue-2`,color:`blue`,variant:2,v:[8,64,0,4,0,8,64,3],h:[8,2,128,0,8,0,16,3],mirrors:[]},{id:`blue-3`,color:`blue`,variant:3,v:[16,4,128,0,4,0,32,3],h:[16,32,4,0,0,64,16,3],mirrors:[]}];function I(e,t,n){switch(n){case 0:return{x:e,y:t};case 1:return{x:15-t,y:e};case 2:return{x:15-e,y:15-t};case 3:return{x:t,y:15-e}}}function St(e,t){let n=/* @__PURE__ */ new Set,r=/* @__PURE__ */ new Set,i=[],a=[];for(let o=0;o<8;o++)for(let s=0;s<8;s++){if(s===7&&o===7)continue;let c=L(e,s,o),l=I(s,o,t);for(let e=0;e<4;e++){if(!c[e])continue;let o=e+t&3;o===0&&l.y>0&&R(i,n,l.x,l.y,!0),o===2&&l.y<15&&R(i,n,l.x,l.y+1,!0),o===3&&l.x>0&&R(a,r,l.x,l.y,!1),o===1&&l.x<15&&R(a,r,l.x+1,l.y,!1)}}return{h:i,v:a}}function Ct(e,t,n){for(let r=0;r<8;r++)for(let i=0;i<8;i++){let a=L(t,i,r),o=I(i,r,n);for(let t=0;t<4;t++)a[t]&&Ke(e,o,t+n&3)}}function L(e,t,n){return[n>0&&!!(e.h[t]&1<<8-n),!!(e.v[n]&1<<7-t),!!(e.h[t]&1<<7-n),t>0&&!!(e.v[n]&1<<8-t)]}function R(e,t,n,r,i){if(wt(n,r,i))return;let a=n*32+r;t.has(a)||(t.add(a),e.push([n,r]))}function wt(e,t,n){return n?(e===7||e===8)&&(t===7||t===8||t===9):(e===7||e===8||e===9)&&(t===7||t===8)}function Tt(e,{xs:t,ys:n}){let r=[];for(let i=0;i<16;i++)for(let a=0;a<16;a++)r.push(Et(e,t[a],t[a+1],n[i],n[i+1]));return r}function Et(e,t,n,r,i){let a={red:0,yellow:0,green:0,blue:0,black:0},o=0,s=0;for(let c=Math.round(r);c<Math.round(i);c+=2)for(let r=Math.round(t);r<Math.round(n);r+=2){let t=(c*e.width+r)*4,n=D(e.data[t],e.data[t+1],e.data[t+2]),i=Ot(n);i&&a[i]++,s+=n.v,o++}let c=Math.max(1,o),l={red:a.red/c,yellow:a.yellow/c,green:a.green/c,blue:a.blue/c,black:0};return{shares:l,hidden:Math.max(l.red,l.yellow,l.green,l.blue)>=.26||s/c<.2}}let Dt=[{colour:`red`,from:340,to:375},{colour:`yellow`,from:38,to:72},{colour:`green`,from:80,to:170},{colour:`blue`,from:190,to:260}];function Ot({h:e,s:t,v:n}){if(t<.15||n<.3)return null;let r=e<20?e+360:e;return Dt.find(({from:e,to:t})=>r>=e&&r<=t)?.colour??null}function kt(e,t,n){let r=[];for(let i of P[t.id]?.targets??[]){let{x:t,y:a}=I(i.x,i.y,n);r.push({expected:i.colour,cell:e[a*16+t]})}return r}function At(e){let t=e.filter(({cell:e})=>!e.hidden);return t.length?2*t.filter(({expected:e,cell:t})=>t.shares[e]>=.012).length/t.length-1:0}let jt=[0,1,2,3].map(e=>F.map(t=>St(t,e))),Mt=[[0,1,2,3],[0,1,3,2],[0,2,1,3],[0,2,3,1],[0,3,1,2],[0,3,2,1],[1,0,2,3],[1,0,3,2],[1,2,0,3],[1,2,3,0],[1,3,0,2],[1,3,2,0],[2,0,1,3],[2,0,3,1],[2,1,0,3],[2,1,3,0],[2,3,0,1],[2,3,1,0],[3,0,1,2],[3,0,2,1],[3,1,0,2],[3,1,2,0],[3,2,0,1],[3,2,1,0]];function Nt(e){let t=e.width,n=Pt(e),r=Ft(n,t),{h:i,v:a}=It(n,r,t),o=Tt(e,r),s=[0,1,2,3].map(e=>Rt(e,i,a,o)),c=Mt[0],l=-1/0,u=-1/0;for(let e of Mt){let t=e.reduce((e,t,n)=>e+s[n][t].score,0);t>l?(u=l,l=t,c=e):t>u&&(u=t)}return{quarters:c.map((e,t)=>s[t][e].quarter),grid:r,margin:l-u,score:l}}function Pt(e){let t=new Float32Array(e.width*e.height);for(let n=0;n<t.length;n++){let r=n*4;t[n]=.299*e.data[r]+.587*e.data[r+1]+.114*e.data[r+2]}return t}function Ft(e,t){let n=t/16,r=Math.round(n*.35),i=Math.round(t*.05),a=new Float32Array(t),o=new Float32Array(t),s=[];for(let n=0;n<t;n++){s.length=0;for(let r=i;r<t-i;r+=2)s.push(e[n*t+r]);a[n]=B(s,.5)}for(let n=0;n<t;n++){s.length=0;for(let r=i;r<t-i;r+=2)s.push(e[r*t+n]);o[n]=B(s,.5)}let c=[0],l=[0];for(let e=1;e<16;e++){let i=Math.round(e*n);c.push(z(o,Math.max(1,i-r),Math.min(t-2,i+r))),l.push(z(a,Math.max(1,i-r),Math.min(t-2,i+r)))}return c.push(t-1),l.push(t-1),{xs:c,ys:l}}function It(e,{xs:t,ys:n},r){let i=r/16,a=Math.max(2,Math.round(i*.1)),o=Math.round(i*.4),s=/* @__PURE__ */ new Float32Array(256),c=/* @__PURE__ */ new Float32Array(256);for(let i=1;i<16;i++){let c=n[i];for(let n=0;n<16;n++){let l=Math.round(t[n]+(t[n+1]-t[n])*.22),u=Math.round(t[n]+(t[n+1]-t[n])*.78);s[n*16+i]=Lt(e,r,l,u,c,a,o,!0)}}for(let i=1;i<16;i++){let s=t[i];for(let t=0;t<16;t++){let l=Math.round(n[t]+(n[t+1]-n[t])*.22),u=Math.round(n[t]+(n[t+1]-n[t])*.78);c[i*16+t]=Lt(e,r,l,u,s,a,o,!1)}}return{h:s,v:c}}function Lt(e,t,n,r,i,a,o,s){let c=[],l=Math.max(0,i-o),u=Math.min(t-1,i+o);for(let i=l;i<=u;i+=2)for(let a=n;a<r;a+=2)c.push(s?e[i*t+a]:e[a*t+i]);let d=Math.max(40,B(c,.8)),f=0;for(let o of[-3,0,3]){let c=Math.min(t-a-1,Math.max(a,i+o)),l=0,u=0;for(let i=c-a;i<=c+a;i++)for(let a=n;a<r;a++)l+=s?e[i*t+a]:e[a*t+i],u++;let p=u>0?Math.max(0,(d-l/u)/d):0;p>f&&(f=p)}return f}function Rt(e,t,n,r){let i=zt(e,t,n),a=T.map((e,t)=>({score:-1/0,quarter:F[t*4]}));return F.forEach((o,s)=>{let c=jt[e][s],l=0;for(let[e,n]of c.h)l+=t[e*16+n]-i;for(let[e,t]of c.v)l+=n[e*16+t]-i;let u=l/Math.max(1,c.h.length+c.v.length)+.2*At(kt(r,o,e)),d=T.indexOf(o.color);u>a[d].score&&(a[d]={score:u,quarter:o})}),a}function zt(e,t,n){let r=e===0||e===3?0:8,i=e===0||e===1?0:8,a=[];for(let e=r;e<r+8;e++)for(let n=Math.max(1,i);n<Math.min(16,i+9);n++)(e===7||e===8)&&n>=7&&n<=9||a.push(t[e*16+n]);for(let e=Math.max(1,r);e<Math.min(16,r+9);e++)for(let t=i;t<i+8;t++)e>=7&&e<=9&&(t===7||t===8)||a.push(n[e*16+t]);return B(a,.65)}function z(e,t,n){let r=t,i=e[t];for(let a=t+1;a<=n;a++)e[a]<i&&(i=e[a],r=a);return r}function B(e,t){return e.length?(e.sort((e,t)=>e-t),e[Math.min(e.length-1,Math.floor(e.length*t))]):0}function V(e){let t=/* @__PURE__ */ new Map;return e.forEach((e,n)=>{for(let r of e.mirrors){let e=I(r.x,r.y,n),i=(n&1)==1?!r.left:r.left;t.set(`${e.x},${e.y}`,{cell:e,left:i,colour:r.color})}}),t}let H=.06,Bt=[`black`,`blue`,`green`];function Vt(e,t=[]){let n=W(e,1),r=U(n.robots)===5?n.robots:Ht(e,n.robots),i=Bt.filter(e=>!r[e]);if(U(r)!==4||i.length!==1){if(U(r)!==3||i.length!==2||!i.includes(`black`))return r;let e=qt(n.cells,r,t);if(!e)return r;let a=i.find(e=>e!==`black`);return{...r,[a]:e[0],black:e[1]}}let a=Kt(n.cells,r,t);if(a)return{...r,[i[0]]:a};if(i[0]!==`black`)return r;let o=n.neutrals.find(e=>!Ut(r,e));return o?{...r,black:{x:o.x,y:o.y}}:r}function Ht(e,t){let n=tn(e);return n>1?{...t,...W(e,n).robots}:t}function U(e){return T.filter(t=>e[t]!==null).length}function Ut(e,t){return T.some(n=>{let r=e[n];return r?.x===t.x&&r.y===t.y})}function Wt(e,t){let n=e.width/16,r=[],i=[];for(let a=0;a<16;a++)for(let o=0;o<16;o++){if(en(o,a))continue;let s=nn(e,o*n,(o+1)*n,a*n,(a+1)*n,t);r.push({x:o,y:a,stats:s}),i.push({x:o,y:a,mean:s.innerMean})}return{read:r,cells:i}}function Gt(e,t,n){return e.filter(({x:e,y:r,stats:i})=>!t.has(`${e},${r}`)&&Zt(i,n)).map(({x:e,y:t,stats:n})=>({x:e,y:t,share:n.neutralShare})).toSorted((e,t)=>t.share-e.share)}function W(e,t){let n={red:null,yellow:null,green:null,blue:null,black:null},r={red:[],yellow:[],green:[],blue:[],black:[]},{read:i,cells:a}=Wt(e,t);for(let{x:e,y:t,stats:n}of i)Yt(r,n,e,t);for(let e of[`red`,`yellow`,`green`,`blue`])n[e]=q(r[e]);let o=/* @__PURE__ */ new Set;for(let e of[`red`,`yellow`,`green`,`blue`]){let t=n[e];t&&o.add(`${t.x},${t.y}`)}for(let{x:e,y:t,stats:n}of i)o.has(`${e},${t}`)||Xt(r.black,n,e,t);return n.black=q(r.black),{robots:n,cells:a,neutrals:Gt(i,o,Jt(a))}}let G=.12,K=.3;function Kt(e,t,n){let r=/* @__PURE__ */ new Set([...T.map(e=>t[e]).filter(e=>e!==null).map(e=>`${e.x},${e.y}`),...n.map(e=>`${e.x},${e.y}`)]),[i,a]=e.filter(e=>!r.has(`${e.x},${e.y}`)).toSorted((e,t)=>e.mean-t.mean);if(!i)return null;let o={x:i.x,y:i.y};return i.mean<G&&(!a||i.mean<a.mean*.6)||i.mean<K&&(!a||i.mean<a.mean*.8)?o:null}function qt(e,t,n){let r=/* @__PURE__ */ new Set([...T.map(e=>t[e]).filter(e=>e!==null).map(e=>`${e.x},${e.y}`),...n.map(e=>`${e.x},${e.y}`)]),[i,a]=e.filter(e=>!r.has(`${e.x},${e.y}`)).toSorted((e,t)=>e.mean-t.mean);return!i||!a||i.mean>=G||a.mean>=K?null:[{x:i.x,y:i.y},{x:a.x,y:a.y}]}function Jt(e){let t=e.map(e=>e.mean).toSorted((e,t)=>e-t);return t[Math.floor(t.length/2)]??0}function Yt(e,t,n,r){for(let i of[`red`,`yellow`,`green`,`blue`]){let a=t.shares[i];i===`blue`&&t.rawBlue>=.6?e.blue.push({x:n,y:r,share:Math.max(a,t.rawBlue)}):a>=.26&&e[i].push({x:n,y:r,share:a})}}function Xt(e,t,n,r){t.innerDark>=.2&&t.darkShare>=.4&&t.innerColour<=H&&e.push({x:n,y:r,share:t.innerDark})}function Zt(e,t){return e.neutralShare>=.9&&e.innerColour<=H&&e.innerMean<t*.7}function q(e){if(!e.length)return null;let t=new Map(e.map(e=>[J(e),e])),n=Qt(e.reduce((e,t)=>t.share>e.share?t:e),t);return{x:n.x,y:n.y}}function J({x:e,y:t}){return`${e},${t}`}function Qt(e,t){let n=/* @__PURE__ */ new Set,r=e;for(;!n.has(J(r));){n.add(J(r));let e=$t(r,t);if(!e)return r;r=e}return r}function $t(e,t){let n=t.get(`${e.x},${e.y+1}`);return n&&n.share>=e.share*.35?n:null}function en(e,t){return(e===7||e===8)&&(t===7||t===8)}function tn(e){let t=0,n=0;for(let r=0;r<e.height;r+=8)for(let i=0;i<e.width;i+=8)t+=X(e,i,r).v,n+=1;let r=t/Math.max(1,n);return r<.4?Math.min(2.6,.45/Math.max(r,.12)):1}function nn(e,t,n,r,i,a){let o={left:t,right:n,top:r,bottom:i},s=rn(o),c=an(e,o,a),l=on(e,o,s,a),u=Math.max(1,l.total),d=l.sum/u,f=cn(e,o,s,a,d);return{shares:{red:c.counts.red/Math.max(1,c.total),yellow:c.counts.yellow/Math.max(1,c.total),green:c.counts.green/Math.max(1,c.total),blue:c.counts.blue/Math.max(1,c.total),black:0},rawBlue:l.blue/u,darkShare:l.dark/u,neutralShare:l.neutral/u,innerDark:f/u,innerColour:l.colour/u,innerMean:d}}function rn({left:e,right:t,top:n,bottom:r}){let i=t-e,a=r-n;return{left:e+i*.22,right:t-i*.22,top:n+a*.22,bottom:r-a*.22}}function Y(e,t,n){return e>=n.left&&e<n.right&&t>=n.top&&t<n.bottom}function an(e,t,n){let r={red:0,yellow:0,green:0,blue:0,black:0},i=0;for(let a=Math.round(t.top);a<Math.round(t.bottom);a+=2)for(let o=Math.round(t.left);o<Math.round(t.right);o+=2){let{h:t,s,v:c}=X(e,o,a),l=fn(t,s,c*n);i++,l&&r[l]++}return{counts:r,total:i}}function on(e,t,n,r){let i={total:0,sum:0,colour:0,blue:0,dark:0,neutral:0};for(let a=Math.round(t.top);a<Math.round(t.bottom);a+=2)for(let o=Math.round(t.left);o<Math.round(t.right);o+=2)Y(o,a,n)&&sn(i,X(e,o,a),r);return i}function sn(e,{h:t,s:n,v:r},i){e.total++,e.sum+=r,fn(t,n,r*i)&&e.colour++,un(t,n,r)&&e.blue++,r<.3&&e.dark++,dn(n,r)&&e.neutral++}function cn(e,t,n,r,i){let a=0;for(let o=Math.round(t.top);o<Math.round(t.bottom);o+=2)for(let s=Math.round(t.left);s<Math.round(t.right);s+=2)Y(s,o,n)&&ln(e,s,o,r,i)&&a++;return a}function ln(e,t,n,r,i){let{s:a,v:o}=X(e,t,n),s=o*r;return pn(a,s)&&s<i*.6}function X(e,t,n){let r=(n*e.width+t)*4;return D(e.data[r],e.data[r+1],e.data[r+2])}function un(e,t,n){return e>=170&&e<285&&t>=.25&&n>=.12}function dn(e,t){return e<.2&&t<.8}function fn(e,t,n){return t<=.3||n<=.2&&!(t>.5&&n>.08)?null:e>=335||e<24?`red`:e<60?`yellow`:e<170?`green`:e<275?`blue`:null}function pn(e,t){return t<.3&&e<.45}function mn(e){let t=Ge(),{quarters:n,grid:r,margin:i,score:a}=Nt(e);return n.forEach((e,n)=>Ct(t,e,n)),t.robots=Vt(e,[...V(n).values()].map(e=>e.cell)),{board:t,quarters:n,centerSymbol:$e(e),centerOffset:Je(e),grid:r,margin:i,score:a}}function hn(e,t){let n=[];for(let r=0;r<4;r++){let{x:i,y:a}=e[r],{x:o,y:s}=t[r];n.push([i,a,1,0,0,0,-o*i,-o*a,o]),n.push([0,0,0,i,a,1,-s*i,-s*a,s])}return[...gn(n),1]}function gn(e){let t=e.length;for(let n=0;n<t;n++){let r=n;for(let i=n+1;i<t;i++)Math.abs(e[i][n])>Math.abs(e[r][n])&&(r=i);[e[n],e[r]]=[e[r],e[n]];let i=e[n][n];if(Math.abs(i)<1e-10)throw Error(`degenerate corners`);for(let r=0;r<t;r++){if(r===n)continue;let a=e[r][n]/i;if(a!==0)for(let i=n;i<=t;i++)e[r][i]-=a*e[n][i]}}return e.map((e,n)=>e[t]/e[n])}function _n(e,t,n){let r=hn([{x:0,y:0},{x:n,y:0},{x:n,y:n},{x:0,y:n}],t),i=new ImageData(n,n);for(let t=0;t<n;t++)for(let a=0;a<n;a++){let o=r[6]*a+r[7]*t+r[8];vn(e,(r[0]*a+r[1]*t+r[2])/o,(r[3]*a+r[4]*t+r[5])/o,i.data,(t*n+a)*4)}return i}function vn(e,t,n,r,i){let a=Math.min(Math.max(t,0),e.width-1),o=Math.min(Math.max(n,0),e.height-1),s=Math.floor(a),c=Math.floor(o),l=Math.min(s+1,e.width-1),u=Math.min(c+1,e.height-1),d=a-s,f=o-c,p=e.width*4;for(let t=0;t<3;t++){let n=e.data[c*p+s*4+t]*(1-d)+e.data[c*p+l*4+t]*d,a=e.data[u*p+s*4+t]*(1-d)+e.data[u*p+l*4+t]*d;r[i+t]=n*(1-f)+a*f}r[i+3]=255}function yn(e,t){let n=e.width,r=new ImageData(n,n),i=n/16,a=bn(t.xs,e.width),o=bn(t.ys,e.height);for(let t=0;t<n;t++){let s=Math.min(15,Math.floor(t/i)),c=o[s]+(t-s*i)/i*(o[s+1]-o[s]);for(let o=0;o<n;o++){let s=Math.min(15,Math.floor(o/i));xn(e,a[s]+(o-s*i)/i*(a[s+1]-a[s]),c,r,(t*n+o)*4)}}return r}function bn(e,t){return Array.from({length:17},(n,r)=>{let i=e[r];return typeof i==`number`&&Number.isFinite(i)?Math.min(Math.max(i,0),t-1):r/16*t})}function xn(e,t,n,r,i){let a=Math.min(e.width-1,Math.max(0,Math.floor(t))),o=Math.min(e.height-1,Math.max(0,Math.floor(n))),s=Math.min(e.width-1,a+1),c=Math.min(e.height-1,o+1),l=t-a,u=n-o;for(let t=0;t<4;t++){let n=e.data[(o*e.width+a)*4+t],d=e.data[(o*e.width+s)*4+t],f=e.data[(c*e.width+a)*4+t],p=e.data[(c*e.width+s)*4+t];r.data[i+t]=n*(1-l)*(1-u)+d*l*(1-u)+f*(1-l)*u+p*l*u}r.data[i+3]=255}function Sn(e,t){return t.map(t=>{let n=_n(e,t,800),r=mn(n),i=yn(n,r.grid);return{quad:t,even:i,parsed:mn(i),photoGrid:{xs:r.grid.xs.map(e=>e/800),ys:r.grid.ys.map(e=>e/800)}}}).reduce((e,t)=>t.parsed.score>e.parsed.score?t:e)}let Cn={black:0,red:1,green:2,yellow:3,blue:4};function wn(e){let t=[];return e.forEach((e,n)=>{let r=P[e.id];if(r?.vortex){let e=I(r.vortex.x,r.vortex.y,n);t.push({cell:e,colour:`any`,label:`vortex`,rotation:n*90})}}),t.length===0&&t.push({cell:{x:7,y:7},colour:`any`,label:`vortex`}),e.forEach((e,n)=>{for(let r of P[e.id]?.targets??[]){let e=I(r.x,r.y,n);t.push({cell:e,colour:r.colour,label:`${r.colour} ${r.shape}`,rotation:n*90})}}),t}let Tn=[`black`,`red`,`green`,`yellow`,`blue`],En=[{x:7,y:7},{x:8,y:7},{x:7,y:8},{x:8,y:8}];function Dn(e,t,n){let r=new Set(t.map(e=>e.position.toString(16)));for(let t of Object.values(e.robots))t&&r.add(Z(t).toString(16));return r.add(Z(n).toString(16)),En.find(t=>!r.has(Z(t).toString(16))&&E(e,t,0)&&E(e,t,1)&&E(e,t,2)&&E(e,t,3))??null}function On(e,t,n){let r=n??wn(t)[0],i=kn(t),a=Tn.filter(t=>!e.robots[t]);if(a.length>1)return null;let o=a.length===1?Dn(e,i,r.cell):null;if(a.length===1&&!o)return null;let s=[16,16];for(let t=0;t<16;t++){let n=0;for(let r=0;r<=16;r++)e.hWalls[r]>>t&1&&(n|=1<<(r&15));Q(s,n|1)}for(let t=0;t<16;t++){let n=0;for(let r=0;r<=16;r++)e.vWalls[r]>>t&1&&(n|=1<<(r&15));Q(s,n|1)}s.push(i.length);for(let e of i)s.push(e.position,e.byte);s.push(5);for(let t of Tn)s.push(Z(e.robots[t]??o));let c=r.colour===`any`?255:Cn[r.colour];return s.push(Z(r.cell),c),`https://ricochetrobots.kevincox.ca/#s=`+An(s)}function kn(e){let t=[];return e.forEach((e,n)=>{for(let r of e.mirrors){let e=I(r.x,r.y,n),i=(n&1)==1?!r.left:r.left;t.push({position:Z(e),byte:64|(i?128:0)|Cn[r.color]})}}),t.toSorted((e,t)=>e.position-t.position)}function Z(e){return(e.x&15)<<4|e.y&15}function Q(e,t){e.push(t&255,t>>8&255)}function An(e){let t=``;for(let n of e)t+=String.fromCharCode(n);return btoa(t).replace(/\+/g,`-`).replace(/\//g,`_`).replace(/=+$/,``)}let jn={triangle:`triangle`,moon:`circle`,planet:`square`,star:`hex`};function Mn(e,t,n){if(n===`vortex`){for(let[t,n]of e.entries()){let e=P[n.id]?.vortex;if(e)return{cell:I(e.x,e.y,t),colour:`any`,label:`vortex`}}return{cell:{x:7,y:7},colour:`any`,label:`vortex`}}let r=jn[n]??n;for(let[n,i]of e.entries()){let e=P[i.id]?.targets.find(e=>e.colour===t&&e.shape===r);if(e)return{cell:I(e.x,e.y,n),colour:e.colour,label:`${e.colour} ${e.shape}`}}return null}let Nn={name:`ricochetrobots`,version:`0.1.1`,author:`Kevin Cox`,licence:`Apache-2.0`,url:`https://gitlab.com/kevincox/ricochetrobots`},$=[`black`,`red`,`green`,`yellow`,`blue`],Pn=[{x:7,y:7},{x:8,y:7},{x:7,y:8},{x:8,y:8}];function Fn(e){return Pn.find(t=>!In(e,t)||e.target.cell.x===t.x&&e.target.cell.y===t.y?!1:!Object.values(e.robots).some(e=>e&&e.x===t.x&&e.y===t.y))??null}function In(e,{x:t,y:n}){let r=((e.hWalls[n]??0)>>t&1)==1,i=((e.hWalls[n+1]??0)>>t&1)==1,a=((e.vWalls[t]??0)>>n&1)==1,o=((e.vWalls[t+1]??0)>>n&1)==1;return r&&i&&a&&o}function Ln(e){if(e.width>16||e.height>16)return`boards up to 16 by 16 only`;let t=$.filter(t=>!e.robots[t]).length;return t>1?`${t} robots are missing and it can carry only one spare`:t===1&&Fn(e)===null?`the spare robot has nowhere sealed to stand, and a live spare would change the answer`:null}function Rn(e,t){let n=Fn(t)??{x:15,y:15},r=performance.now(),{Solve:i}=e.execute({Solve:zn(e,t,n).to_compact()});return{moves:(i.steps??[]).map(e=>({robot:$[e.robot],dir:e.direction})),states:i.visited_states,timeMs:performance.now()-r}}function zn({Game:e},t,n){let r=e.default(),i=(e,n)=>e<t.width&&n<t.height;for(let e=0;e<16;e++)for(let n=0;n<16;n++){if(r.clear_mirror({x:n,y:e}),!i(n,e)){r.set_walls({x:n,y:e},!0,!0,!0,!0);continue}let a=((t.hWalls[e]??0)>>n&1)==1,o=((t.hWalls[e+1]??0)>>n&1)==1,s=((t.vWalls[n]??0)>>e&1)==1,c=((t.vWalls[n+1]??0)>>e&1)==1;r.set_walls({x:n,y:e},a,c,o,s)}let a=$.find(e=>!t.robots[e])??`black`;for(let e of t.mirrors)r.set_mirror(e.cell,e.lean===`left`,$.indexOf(e.robot??a));for(let[e,i]of $.entries())r.set_robot(e,t.robots[i]??n);return r.target={robot:t.target.robot===null?null:$.indexOf(t.target.robot),position:t.target.cell},r}var Bn=/* @__PURE__ */ n({default:()=>Vn}),Vn,Hn=t((()=>{Vn=`let imports = {};
imports['__wbindgen_placeholder__'] = module.exports;
let wasm;
const { TextDecoder, TextEncoder } = require(\`util\`);

const heap = new Array(128).fill(undefined);

heap.push(undefined, null, true, false);

function getObject(idx) { return heap[idx]; }

let heap_next = heap.length;

function dropObject(idx) {
    if (idx < 132) return;
    heap[idx] = heap_next;
    heap_next = idx;
}

function takeObject(idx) {
    const ret = getObject(idx);
    dropObject(idx);
    return ret;
}

let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true, fatal: true });

cachedTextDecoder.decode();

let cachedUint8Memory0 = null;

function getUint8Memory0() {
    if (cachedUint8Memory0 === null || cachedUint8Memory0.byteLength === 0) {
        cachedUint8Memory0 = new Uint8Array(wasm.memory.buffer);
    }
    return cachedUint8Memory0;
}

function getStringFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return cachedTextDecoder.decode(getUint8Memory0().subarray(ptr, ptr + len));
}

function addHeapObject(obj) {
    if (heap_next === heap.length) heap.push(heap.length + 1);
    const idx = heap_next;
    heap_next = heap[idx];

    heap[idx] = obj;
    return idx;
}

let WASM_VECTOR_LEN = 0;

let cachedTextEncoder = new TextEncoder('utf-8');

const encodeString = (typeof cachedTextEncoder.encodeInto === 'function'
    ? function (arg, view) {
    return cachedTextEncoder.encodeInto(arg, view);
}
    : function (arg, view) {
    const buf = cachedTextEncoder.encode(arg);
    view.set(buf);
    return {
        read: arg.length,
        written: buf.length
    };
});

function passStringToWasm0(arg, malloc, realloc) {

    if (realloc === undefined) {
        const buf = cachedTextEncoder.encode(arg);
        const ptr = malloc(buf.length, 1) >>> 0;
        getUint8Memory0().subarray(ptr, ptr + buf.length).set(buf);
        WASM_VECTOR_LEN = buf.length;
        return ptr;
    }

    let len = arg.length;
    let ptr = malloc(len, 1) >>> 0;

    const mem = getUint8Memory0();

    let offset = 0;

    for (; offset < len; offset++) {
        const code = arg.charCodeAt(offset);
        if (code > 0x7F) break;
        mem[ptr + offset] = code;
    }

    if (offset !== len) {
        if (offset !== 0) {
            arg = arg.slice(offset);
        }
        ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
        const view = getUint8Memory0().subarray(ptr + offset, ptr + len);
        const ret = encodeString(arg, view);

        offset += ret.written;
        ptr = realloc(ptr, len, offset, 1) >>> 0;
    }

    WASM_VECTOR_LEN = offset;
    return ptr;
}

function isLikeNone(x) {
    return x === undefined || x === null;
}

let cachedInt32Memory0 = null;

function getInt32Memory0() {
    if (cachedInt32Memory0 === null || cachedInt32Memory0.byteLength === 0) {
        cachedInt32Memory0 = new Int32Array(wasm.memory.buffer);
    }
    return cachedInt32Memory0;
}

let cachedFloat64Memory0 = null;

function getFloat64Memory0() {
    if (cachedFloat64Memory0 === null || cachedFloat64Memory0.byteLength === 0) {
        cachedFloat64Memory0 = new Float64Array(wasm.memory.buffer);
    }
    return cachedFloat64Memory0;
}

let cachedBigInt64Memory0 = null;

function getBigInt64Memory0() {
    if (cachedBigInt64Memory0 === null || cachedBigInt64Memory0.byteLength === 0) {
        cachedBigInt64Memory0 = new BigInt64Array(wasm.memory.buffer);
    }
    return cachedBigInt64Memory0;
}

function debugString(val) {
    // primitive types
    const type = typeof val;
    if (type == 'number' || type == 'boolean' || val == null) {
        return  \`\${val}\`;
    }
    if (type == 'string') {
        return \`"\${val}"\`;
    }
    if (type == 'symbol') {
        const description = val.description;
        if (description == null) {
            return 'Symbol';
        } else {
            return \`Symbol(\${description})\`;
        }
    }
    if (type == 'function') {
        const name = val.name;
        if (typeof name == 'string' && name.length > 0) {
            return \`Function(\${name})\`;
        } else {
            return 'Function';
        }
    }
    // objects
    if (Array.isArray(val)) {
        const length = val.length;
        let debug = '[';
        if (length > 0) {
            debug += debugString(val[0]);
        }
        for(let i = 1; i < length; i++) {
            debug += ', ' + debugString(val[i]);
        }
        debug += ']';
        return debug;
    }
    // Test for built-in
    const builtInMatches = /\\[object ([^\\]]+)\\]/.exec(toString.call(val));
    let className;
    if (builtInMatches.length > 1) {
        className = builtInMatches[1];
    } else {
        // Failed to match the standard '[object ClassName]'
        return toString.call(val);
    }
    if (className == 'Object') {
        // we're a user defined class or Object
        // JSON.stringify avoids problems with cycles, and is generally much
        // easier than looping through ownProperties of \`val\`.
        try {
            return 'Object(' + JSON.stringify(val) + ')';
        } catch (_) {
            return 'Object';
        }
    }
    // errors
    if (val instanceof Error) {
        return \`\${val.name}: \${val.message}\\n\${val.stack}\`;
    }
    // TODO we could test for more things here, like \`Set\`s and \`Map\`s.
    return className;
}

let cachedUint32Memory0 = null;

function getUint32Memory0() {
    if (cachedUint32Memory0 === null || cachedUint32Memory0.byteLength === 0) {
        cachedUint32Memory0 = new Uint32Array(wasm.memory.buffer);
    }
    return cachedUint32Memory0;
}

function getArrayJsValueFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    const mem = getUint32Memory0();
    const slice = mem.subarray(ptr / 4, ptr / 4 + len);
    const result = [];
    for (let i = 0; i < slice.length; i++) {
        result.push(takeObject(slice[i]));
    }
    return result;
}
/**
* Get the stock tiles marked with the given color.
*
* These are the tiles that shipped with the physical game.
*
* A quarter of a give colour always contains the gear target of that colour. (But right now this library doesn't track target locations.)
* @param {number} color
* @returns {Quarters}
*/
module.exports.quarters_for_color = function(color) {
    const ret = wasm.quarters_for_color(color);
    return Quarters.__wrap(ret);
};

/**
* @param {any} msg
* @returns {any}
*/
module.exports.execute = function(msg) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        wasm.execute(retptr, addHeapObject(msg));
        var r0 = getInt32Memory0()[retptr / 4 + 0];
        var r1 = getInt32Memory0()[retptr / 4 + 1];
        var r2 = getInt32Memory0()[retptr / 4 + 2];
        if (r2) {
            throw takeObject(r1);
        }
        return takeObject(r0);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
};

function handleError(f, args) {
    try {
        return f.apply(this, args);
    } catch (e) {
        wasm.__wbindgen_export_3(addHeapObject(e));
    }
}

const GameFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_game_free(ptr >>> 0));
/**
*/
class Game {

    static __wrap(ptr) {
        ptr = ptr >>> 0;
        const obj = Object.create(Game.prototype);
        obj.__wbg_ptr = ptr;
        GameFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }

    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        GameFinalization.unregister(this);
        return ptr;
    }

    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_game_free(ptr);
    }
    /**
    * A default board.
    *
    * This isn't anything special, just a vaguely interesting game that doesn't take too long to solve.
    *
    * The exact value isn't guaranteed to be stable.
    * @returns {Game}
    */
    static default() {
        const ret = wasm.game_default();
        return Game.__wrap(ret);
    }
    /**
    * @returns {Game}
    */
    clone() {
        const ret = wasm.game_clone(this.__wbg_ptr);
        return Game.__wrap(ret);
    }
    /**
    * @param {Position} pos
    * @param {boolean} n
    * @param {boolean} e
    * @param {boolean} s
    * @param {boolean} w
    */
    set_walls(pos, n, e, s, w) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.game_set_walls(retptr, this.__wbg_ptr, addHeapObject(pos), n, e, s, w);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * @param {Position} pos
    * @param {boolean} left
    * @param {number} color
    */
    set_mirror(pos, left, color) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.game_set_mirror(retptr, this.__wbg_ptr, addHeapObject(pos), left, color);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * @param {Position} pos
    */
    clear_mirror(pos) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.game_clear_mirror(retptr, this.__wbg_ptr, addHeapObject(pos));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * @param {number} quadrant
    * @param {number} color
    * @param {number} id
    */
    set_quadrant(quadrant, color, id) {
        wasm.game_set_quadrant(this.__wbg_ptr, quadrant, color, id);
    }
    /**
    * Get the position of a robot.
    * @param {number} robot
    * @returns {Position}
    */
    robot(robot) {
        const ret = wasm.game_robot(this.__wbg_ptr, robot);
        return takeObject(ret);
    }
    /**
    * Set the position of a robot.
    * @param {number} robot
    * @param {Position} pos
    */
    set_robot(robot, pos) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.game_set_robot(retptr, this.__wbg_ptr, robot, addHeapObject(pos));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * @returns {Target}
    */
    get target() {
        const ret = wasm.game_target(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * @param {Target} target
    */
    set target(target) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.game_set_target(retptr, this.__wbg_ptr, addHeapObject(target));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Get a list of "good" target locations.
    * @returns {(Position)[]}
    */
    target_candidates() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.game_target_candidates(retptr, this.__wbg_ptr);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var v1 = getArrayJsValueFromWasm0(r0, r1).slice();
            wasm.__wbindgen_export_2(r0, r1 * 4, 4);
            return v1;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Get a HTML string representing the game.
    *
    * (actually SVG, but valid HTML)
    * @returns {string}
    */
    to_html() {
        let deferred1_0;
        let deferred1_1;
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.game_to_html(retptr, this.__wbg_ptr);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            deferred1_0 = r0;
            deferred1_1 = r1;
            return getStringFromWasm0(r0, r1);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            wasm.__wbindgen_export_2(deferred1_0, deferred1_1, 1);
        }
    }
    /**
    * Deserialize text representation into a game.
    * @param {string} text
    * @returns {Game}
    */
    static from_text(text) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passStringToWasm0(text, wasm.__wbindgen_export_0, wasm.__wbindgen_export_1);
            const len0 = WASM_VECTOR_LEN;
            wasm.game_from_text(retptr, ptr0, len0);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return Game.__wrap(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Serialize the game into the text representation.
    * @returns {string}
    */
    to_text() {
        let deferred1_0;
        let deferred1_1;
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.game_to_text(retptr, this.__wbg_ptr);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            deferred1_0 = r0;
            deferred1_1 = r1;
            return getStringFromWasm0(r0, r1);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            wasm.__wbindgen_export_2(deferred1_0, deferred1_1, 1);
        }
    }
    /**
    * Deserialize a compact representation in to a game.
    * @param {string} state
    * @returns {Game}
    */
    static from_compact(state) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passStringToWasm0(state, wasm.__wbindgen_export_0, wasm.__wbindgen_export_1);
            const len0 = WASM_VECTOR_LEN;
            wasm.game_from_compact(retptr, ptr0, len0);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return Game.__wrap(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Serialize the game into the compact representation.
    * @returns {string}
    */
    to_compact() {
        let deferred1_0;
        let deferred1_1;
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.game_to_compact(retptr, this.__wbg_ptr);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            deferred1_0 = r0;
            deferred1_1 = r1;
            return getStringFromWasm0(r0, r1);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            wasm.__wbindgen_export_2(deferred1_0, deferred1_1, 1);
        }
    }
    /**
    * Serialize a game into the DriftingDroids game ID if possible.
    *
    * This is used for interchange with [DriftingDroids](https://github.com/smack42/DriftingDroids). Note that only boards using stock tiles can be represented by this format.
    * @returns {string | undefined}
    */
    to_driftingdroids() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.game_to_driftingdroids(retptr, this.__wbg_ptr);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            let v1;
            if (r0 !== 0) {
                v1 = getStringFromWasm0(r0, r1).slice();
                wasm.__wbindgen_export_2(r0, r1 * 1, 1);
            }
            return v1;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Deserialize a DrifitingDroids game ID into a game.
    *
    * All valid DrifitingDroids codes can be deserialized.
    * @param {string} str
    * @returns {Game}
    */
    static from_driftingdroids(str) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passStringToWasm0(str, wasm.__wbindgen_export_0, wasm.__wbindgen_export_1);
            const len0 = WASM_VECTOR_LEN;
            wasm.game_from_driftingdroids(retptr, ptr0, len0);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return Game.__wrap(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
}
module.exports.Game = Game;

const QuartersFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_quarters_free(ptr >>> 0));
/**
* A pre-composed set of quarters of a game board with walls.
*/
class Quarters {

    static __wrap(ptr) {
        ptr = ptr >>> 0;
        const obj = Object.create(Quarters.prototype);
        obj.__wbg_ptr = ptr;
        QuartersFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }

    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        QuartersFinalization.unregister(this);
        return ptr;
    }

    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_quarters_free(ptr);
    }
    /**
    * @returns {number}
    */
    len() {
        const ret = wasm.quarters_len(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
    * A HTML visualization of the specified quarter.
    * @param {number} quadrant
    * @param {number} i
    * @returns {string}
    */
    to_html(quadrant, i) {
        let deferred1_0;
        let deferred1_1;
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.quarters_to_html(retptr, this.__wbg_ptr, quadrant, i);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            deferred1_0 = r0;
            deferred1_1 = r1;
            return getStringFromWasm0(r0, r1);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            wasm.__wbindgen_export_2(deferred1_0, deferred1_1, 1);
        }
    }
}
module.exports.Quarters = Quarters;

const SolutionFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_solution_free(ptr >>> 0));
/**
* A sequence of moves that solves a puzzle.
*/
class Solution {

    static __wrap(ptr) {
        ptr = ptr >>> 0;
        const obj = Object.create(Solution.prototype);
        obj.__wbg_ptr = ptr;
        SolutionFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }

    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        SolutionFinalization.unregister(this);
        return ptr;
    }

    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_solution_free(ptr);
    }
    /**
    * @param {SolutionSerialized} v
    * @returns {Solution}
    */
    static deserialize(v) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.solution_deserialize(retptr, addHeapObject(v));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return Solution.__wrap(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Serialize the game solution the text representation.
    * @returns {SolutionSerialized}
    */
    to_text() {
        const ret = wasm.solution_to_text(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * The number of moves in the solution.
    * @returns {number}
    */
    len() {
        const ret = wasm.solution_len(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
    * The game this solution solves.
    *
    * This is the state before any moves have been made.
    * @returns {Game}
    */
    start_game() {
        const ret = wasm.solution_start_game(this.__wbg_ptr);
        return Game.__wrap(ret);
    }
    /**
    * Get the nth step of a solution.
    * @param {number} i
    * @returns {Step}
    */
    step(i) {
        const ret = wasm.solution_step(this.__wbg_ptr, i);
        return Step.__wrap(ret);
    }
    /**
    * The number of game states search to find this solution.
    *
    * This number isn't particularly accurate or anyting, but just gives a rough display of the difficulty of finding the solution.
    * @returns {number}
    */
    visited_state_count() {
        const ret = wasm.solution_visited_state_count(this.__wbg_ptr);
        return ret >>> 0;
    }
}
module.exports.Solution = Solution;

const StepFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_step_free(ptr >>> 0));
/**
* A step in the solution.
*/
class Step {

    static __wrap(ptr) {
        ptr = ptr >>> 0;
        const obj = Object.create(Step.prototype);
        obj.__wbg_ptr = ptr;
        StepFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }

    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        StepFinalization.unregister(this);
        return ptr;
    }

    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_step_free(ptr);
    }
    /**
    * The state before this step.
    * @returns {Game}
    */
    before_game() {
        const ret = wasm.step_before_game(this.__wbg_ptr);
        return Game.__wrap(ret);
    }
    /**
    * The state after this step.
    * @returns {Game}
    */
    after_game() {
        const ret = wasm.step_after_game(this.__wbg_ptr);
        return Game.__wrap(ret);
    }
    /**
    * The robot that was moved in this step.
    * @returns {number}
    */
    moved_robot() {
        const ret = wasm.step_moved_robot(this.__wbg_ptr);
        return ret;
    }
    /**
    * The direction that the robot was moved.
    *
    * Note that the robot may bounce, but this is the original movement direction.
    *
    * If you want the full movement path see \`trace\`.
    * @returns {number}
    */
    direction() {
        const ret = wasm.step_direction(this.__wbg_ptr);
        return ret;
    }
    /**
    * The position that the robot was before the move.
    *
    * This is the same as asking for the position of the robot in \`before_game\`.
    * @returns {Position}
    */
    starting_position() {
        const ret = wasm.step_starting_position(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * Get the movement path of a robot during this move.
    *
    * If there are no mirrors this is just the destination. But with mirrors can contain an arbitrary number of positions.
    * @returns {(Position)[]}
    */
    trace() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.step_trace(retptr, this.__wbg_ptr);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var v1 = getArrayJsValueFromWasm0(r0, r1).slice();
            wasm.__wbindgen_export_2(r0, r1 * 4, 4);
            return v1;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
}
module.exports.Step = Step;

module.exports.__wbindgen_object_drop_ref = function(arg0) {
    takeObject(arg0);
};

module.exports.__wbindgen_error_new = function(arg0, arg1) {
    const ret = new Error(getStringFromWasm0(arg0, arg1));
    return addHeapObject(ret);
};

module.exports.__wbindgen_is_object = function(arg0) {
    const val = getObject(arg0);
    const ret = typeof(val) === 'object' && val !== null;
    return ret;
};

module.exports.__wbindgen_is_undefined = function(arg0) {
    const ret = getObject(arg0) === undefined;
    return ret;
};

module.exports.__wbindgen_in = function(arg0, arg1) {
    const ret = getObject(arg0) in getObject(arg1);
    return ret;
};

module.exports.__wbindgen_is_string = function(arg0) {
    const ret = typeof(getObject(arg0)) === 'string';
    return ret;
};

module.exports.__wbindgen_string_get = function(arg0, arg1) {
    const obj = getObject(arg1);
    const ret = typeof(obj) === 'string' ? obj : undefined;
    var ptr1 = isLikeNone(ret) ? 0 : passStringToWasm0(ret, wasm.__wbindgen_export_0, wasm.__wbindgen_export_1);
    var len1 = WASM_VECTOR_LEN;
    getInt32Memory0()[arg0 / 4 + 1] = len1;
    getInt32Memory0()[arg0 / 4 + 0] = ptr1;
};

module.exports.__wbindgen_string_new = function(arg0, arg1) {
    const ret = getStringFromWasm0(arg0, arg1);
    return addHeapObject(ret);
};

module.exports.__wbindgen_is_bigint = function(arg0) {
    const ret = typeof(getObject(arg0)) === 'bigint';
    return ret;
};

module.exports.__wbindgen_bigint_from_u64 = function(arg0) {
    const ret = BigInt.asUintN(64, arg0);
    return addHeapObject(ret);
};

module.exports.__wbindgen_jsval_eq = function(arg0, arg1) {
    const ret = getObject(arg0) === getObject(arg1);
    return ret;
};

module.exports.__wbindgen_jsval_loose_eq = function(arg0, arg1) {
    const ret = getObject(arg0) == getObject(arg1);
    return ret;
};

module.exports.__wbindgen_boolean_get = function(arg0) {
    const v = getObject(arg0);
    const ret = typeof(v) === 'boolean' ? (v ? 1 : 0) : 2;
    return ret;
};

module.exports.__wbindgen_number_get = function(arg0, arg1) {
    const obj = getObject(arg1);
    const ret = typeof(obj) === 'number' ? obj : undefined;
    getFloat64Memory0()[arg0 / 8 + 1] = isLikeNone(ret) ? 0 : ret;
    getInt32Memory0()[arg0 / 4 + 0] = !isLikeNone(ret);
};

module.exports.__wbindgen_as_number = function(arg0) {
    const ret = +getObject(arg0);
    return ret;
};

module.exports.__wbindgen_number_new = function(arg0) {
    const ret = arg0;
    return addHeapObject(ret);
};

module.exports.__wbindgen_object_clone_ref = function(arg0) {
    const ret = getObject(arg0);
    return addHeapObject(ret);
};

module.exports.__wbg_getwithrefkey_edc2c8960f0f1191 = function(arg0, arg1) {
    const ret = getObject(arg0)[getObject(arg1)];
    return addHeapObject(ret);
};

module.exports.__wbg_set_f975102236d3c502 = function(arg0, arg1, arg2) {
    getObject(arg0)[takeObject(arg1)] = takeObject(arg2);
};

module.exports.__wbg_get_44be0491f933a435 = function(arg0, arg1) {
    const ret = getObject(arg0)[arg1 >>> 0];
    return addHeapObject(ret);
};

module.exports.__wbg_length_fff51ee6522a1a18 = function(arg0) {
    const ret = getObject(arg0).length;
    return ret;
};

module.exports.__wbg_new_898a68150f225f2e = function() {
    const ret = new Array();
    return addHeapObject(ret);
};

module.exports.__wbindgen_is_function = function(arg0) {
    const ret = typeof(getObject(arg0)) === 'function';
    return ret;
};

module.exports.__wbg_next_526fc47e980da008 = function(arg0) {
    const ret = getObject(arg0).next;
    return addHeapObject(ret);
};

module.exports.__wbg_next_ddb3312ca1c4e32a = function() { return handleError(function (arg0) {
    const ret = getObject(arg0).next();
    return addHeapObject(ret);
}, arguments) };

module.exports.__wbg_done_5c1f01fb660d73b5 = function(arg0) {
    const ret = getObject(arg0).done;
    return ret;
};

module.exports.__wbg_value_1695675138684bd5 = function(arg0) {
    const ret = getObject(arg0).value;
    return addHeapObject(ret);
};

module.exports.__wbg_iterator_97f0c81209c6c35a = function() {
    const ret = Symbol.iterator;
    return addHeapObject(ret);
};

module.exports.__wbg_get_97b561fb56f034b5 = function() { return handleError(function (arg0, arg1) {
    const ret = Reflect.get(getObject(arg0), getObject(arg1));
    return addHeapObject(ret);
}, arguments) };

module.exports.__wbg_call_cb65541d95d71282 = function() { return handleError(function (arg0, arg1) {
    const ret = getObject(arg0).call(getObject(arg1));
    return addHeapObject(ret);
}, arguments) };

module.exports.__wbg_new_b51585de1b234aff = function() {
    const ret = new Object();
    return addHeapObject(ret);
};

module.exports.__wbg_set_502d29070ea18557 = function(arg0, arg1, arg2) {
    getObject(arg0)[arg1 >>> 0] = takeObject(arg2);
};

module.exports.__wbg_from_d7c216d4616bb368 = function(arg0) {
    const ret = Array.from(getObject(arg0));
    return addHeapObject(ret);
};

module.exports.__wbg_isArray_4c24b343cb13cfb1 = function(arg0) {
    const ret = Array.isArray(getObject(arg0));
    return ret;
};

module.exports.__wbg_instanceof_ArrayBuffer_39ac22089b74fddb = function(arg0) {
    let result;
    try {
        result = getObject(arg0) instanceof ArrayBuffer;
    } catch (_) {
        result = false;
    }
    const ret = result;
    return ret;
};

module.exports.__wbg_isSafeInteger_bb8e18dd21c97288 = function(arg0) {
    const ret = Number.isSafeInteger(getObject(arg0));
    return ret;
};

module.exports.__wbg_entries_e51f29c7bba0c054 = function(arg0) {
    const ret = Object.entries(getObject(arg0));
    return addHeapObject(ret);
};

module.exports.__wbg_buffer_085ec1f694018c4f = function(arg0) {
    const ret = getObject(arg0).buffer;
    return addHeapObject(ret);
};

module.exports.__wbg_newwithbyteoffsetandlength_6da8e527659b86aa = function(arg0, arg1, arg2) {
    const ret = new Uint8Array(getObject(arg0), arg1 >>> 0, arg2 >>> 0);
    return addHeapObject(ret);
};

module.exports.__wbg_new_8125e318e6245eed = function(arg0) {
    const ret = new Uint8Array(getObject(arg0));
    return addHeapObject(ret);
};

module.exports.__wbg_set_5cf90238115182c3 = function(arg0, arg1, arg2) {
    getObject(arg0).set(getObject(arg1), arg2 >>> 0);
};

module.exports.__wbg_length_72e2208bbc0efc61 = function(arg0) {
    const ret = getObject(arg0).length;
    return ret;
};

module.exports.__wbg_instanceof_Uint8Array_d8d9cb2b8e8ac1d4 = function(arg0) {
    let result;
    try {
        result = getObject(arg0) instanceof Uint8Array;
    } catch (_) {
        result = false;
    }
    const ret = result;
    return ret;
};

module.exports.__wbindgen_bigint_get_as_i64 = function(arg0, arg1) {
    const v = getObject(arg1);
    const ret = typeof(v) === 'bigint' ? v : undefined;
    getBigInt64Memory0()[arg0 / 8 + 1] = isLikeNone(ret) ? BigInt(0) : ret;
    getInt32Memory0()[arg0 / 4 + 0] = !isLikeNone(ret);
};

module.exports.__wbindgen_debug_string = function(arg0, arg1) {
    const ret = debugString(getObject(arg1));
    const ptr1 = passStringToWasm0(ret, wasm.__wbindgen_export_0, wasm.__wbindgen_export_1);
    const len1 = WASM_VECTOR_LEN;
    getInt32Memory0()[arg0 / 4 + 1] = len1;
    getInt32Memory0()[arg0 / 4 + 0] = ptr1;
};

module.exports.__wbindgen_throw = function(arg0, arg1) {
    throw new Error(getStringFromWasm0(arg0, arg1));
};

module.exports.__wbindgen_memory = function() {
    const ret = wasm.memory;
    return addHeapObject(ret);
};

const path = require('path').join(__dirname, 'ricochetrobots_bg.wasm');
const bytes = require('fs').readFileSync(path);

const wasmModule = new WebAssembly.Module(bytes);
const wasmInstance = new WebAssembly.Instance(wasmModule, imports);
wasm = wasmInstance.exports;
module.exports.__wasm = wasm;

`})),Un=/* @__PURE__ */ n({default:()=>Wn}),Wn,Gn=t((()=>{Wn=`/ricochet-robots/assets/ricochetrobots_bg-B344cTGX.wasm`}));let Kn=null;async function qn(){return Kn??=(async()=>{try{let e=(await Promise.resolve().then(()=>(Hn(),Bn))).default,t=(await Promise.resolve().then(()=>(Gn(),Un))).default,n=new Uint8Array(await(await fetch(t)).arrayBuffer()),r=e=>{if(e===`fs`)return{readFileSync:()=>n};if(e===`path`)return{join:(...e)=>e.join(`/`)};if(e===`util`)return{TextDecoder,TextEncoder};throw Error(`no stand-in for "${e}"`)},i={exports:{}};return Function(`module`,`exports`,`require`,`__dirname`,`__filename`,e)(i,i.exports,r,`/`,`/ricochetrobots.js`),i.exports}catch{return null}})(),Kn}async function Jn(e){if(Ln(e)!==null)return null;let t=await qn();return t?Rn(t,e):null}function Yn(e,t){return{id:`photo`,width:16,height:16,hWalls:Array.from(e.board.hWalls),vWalls:Array.from(e.board.vWalls),robots:Object.fromEntries(Object.entries(e.board.robots).filter(([,e])=>e!==null).map(([e,t])=>[e,{x:t.x,y:t.y}])),mirrors:[...V(t).values()].filter(t=>!Xn(e.board.robots,t.cell)).map(e=>({cell:{x:e.cell.x,y:e.cell.y},lean:e.left?`left`:`right`,robot:e.colour})),target:{robot:e.target.colour===`any`?null:e.target.colour,cell:{x:e.target.cell.x,y:e.target.cell.y}}}}function Xn(e,t){return Object.values(e).some(e=>e&&e.x===t.x&&e.y===t.y)}self.onmessage=async e=>{let t=e.data;try{let e=t.type===`scan`?await Qn(t):await $n(t);Zn({type:`result`,id:t.id,ok:!0,result:e})}catch(e){Zn({type:`result`,id:t.id,ok:!1,error:e instanceof Error?e.message:String(e)})}};function Zn(e){self.postMessage(e)}async function Qn(e){let t={width:e.image.width,height:e.image.height,data:e.image.data,colorSpace:`srgb`},n=Pe(t),r=n[0]??null,i=e.corners?.length===4?[e.corners]:[],{quad:a,even:o,parsed:s,photoGrid:c}=Sn(t,i.length?i:n.length?n:[tr(t.width,t.height)]),l=new Set(Object.values(s.board.robots).filter(e=>e!==null).map(e=>`${e.x},${e.y}`)),u=wn(s.quarters),d=s.centerSymbol,f=Mn(s.quarters,er(d),d?.shape??`vortex`),p=Math.max(0,u.findIndex(e=>e.label===f?.label&&e.cell.x===f?.cell.x&&e.cell.y===f?.cell.y));return{corners:a.map(({x:e,y:t})=>({x:Math.round(e),y:Math.round(t)})),autoCorners:r?.map(({x:e,y:t})=>({x:Math.round(e),y:Math.round(t)}))??null,board:{hWalls:Array.from(s.board.hWalls),vWalls:Array.from(s.board.vWalls),robots:s.board.robots},quarters:s.quarters.map(e=>({id:e.id,color:e.color})),centerSymbol:d,centerOffset:s.centerOffset,grid:s.grid,photoGrid:c,targets:u,chosen:p,mirrors:[...V(s.quarters).values()].filter(e=>!l.has(`${e.cell.x},${e.cell.y}`)).map(e=>({x:e.cell.x,y:e.cell.y,left:e.left,colour:e.colour})),warped:{width:o.width,height:o.height,data:o.data}}}async function $n(e){let t=e.quarters.map(e=>F.find(t=>t.id===e.id)).filter(e=>!!e),n=On({...e.board,robots:e.board.robots},t,e.target),r=i(Yn({board:e.board,quarters:t,target:e.target},t)),a=await Jn(r);return a?{link:n,solution:{moves:a.moves.length,steps:ce(r,a.moves)},missing:!1,answer:{moves:a.moves,states:a.states,timeMs:a.timeMs,complete:!0,solver:Nn}}:{link:n,solution:null,missing:!1,answer:{refused:Ln(r)??`the engine could not be loaded`}}}function er(e){return e?e.color===`vortex`?`any`:e.color:`any`}function tr(e,t){let n=.06;return[{x:e*n,y:t*n},{x:e*.94,y:t*n},{x:e*.94,y:t*.94},{x:e*n,y:t*.94}]}})();