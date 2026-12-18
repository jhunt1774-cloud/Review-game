(()=>{'use strict';
// Recompute numeric answers from operands independently of the answer index.
// Skip verbal/formatted responses instead of counting them as verified.
const sum=v=>v.reduce((a,b)=>a+b,0),mean=v=>sum(v)/v.length;
const median=v=>{const a=[...v].sort((x,y)=>x-y),i=a.length>>1;return a.length%2?a[i]:(a[i]+a[i-1])/2};
function factor(a,b){for(let k=Math.min(a,b);k>=1;k--)if(!(a%k||b%k))return k}
const measure=fn=>(c,q)=>fn(...q.text.replaceAll('−','-').match(/-?\d+(?:\.\d+)?(?:\/\d+)?/g).map(numeric));
const formulas={
 divide:c=>c.a/c.b,fraction:c=>c.n/c.d,multiply:c=>c.a*c.k,percent:c=>c.p*c.n/100,
 'fraction-division':c=>c.a*c.d/(c.b*c.c),'decimal-add':c=>(c.a+c.b)/c.scale,
 'decimal-product':c=>c.a*c.b/c.scale,'decimal-division':c=>c.a/c.b,
 gcf:c=>factor(c.a,c.b),lcm:c=>c.a*c.b/factor(c.a,c.b),negate:c=>-c.n,
 maximum:c=>Math.max(...c.values),absolute:c=>Math.abs(c.a),
 distance:({points:[a,b]})=>Math.hypot(b[0]-a[0],b[1]-a[1]),
 'power-sum':c=>c.a**c.p+c.b,linear:c=>c.a*c.x+c.b,
 triangle:measure((b,h)=>b*h/2),rectangle:measure((b,h)=>b*h),'prism-fraction':measure((a,b,h)=>a*b*h),
 perimeter:measure((x,y,u,v,w,z)=>2*(Math.abs(u-x)+Math.abs(z-y))),
 'rectangle-width':measure((x,y,u)=>Math.abs(u-x)),
 'cube-surface':measure(a=>6*a*a),surface:measure((a,b,c,d,e,f)=>2*(d===undefined?a*b+a*c+b*c:a*b+c*d+e*f)),
 range:c=>Math.max(...c.values)-Math.min(...c.values),mean:c=>mean(c.values),
 frequency:c=>c.values.filter(n=>n===c.target).length,median:c=>median(c.values),
 iqr:c=>{const v=[...c.values].sort((a,b)=>a-b),k=v.length>>1;return median(v.slice(-k))-median(v.slice(0,k))},
 length:c=>c.values.length,discount:c=>c.amount*(100-c.p)/100,tax:c=>c.amount*(100+c.p)/100,
 interest:c=>c.amount*c.p*c.years/100,subtract:c=>c.a-c.b,sum:c=>sum(c.values),
 'decimal-difference':c=>(c.a-c.b)/c.scale,balance:c=>c.payment-c.debt,
 'fraction-product':c=>c.a*c.c/c.b,'percent-factor':c=>1+c.sign*c.p/100,
 'two-step':c=>(c.total-c.b)/c.a,parentheses:c=>c.total/c.a-c.b,
 'scale-length':measure((a,b,x)=>x*b/a),'scale-area':measure((a,b,k)=>a*b*k*k),
 'triangle-angle':measure((x,y)=>180-x-y),circumference:measure((r,pi)=>2*pi*r),'circle-area':measure((r,pi)=>pi*r*r),
 prism:measure((area,h)=>area*h),'mean-difference':c=>Math.abs(mean(c.first)-mean(c.second)),
 mad:c=>mean(c.values.map(v=>Math.abs(v-mean(c.values)))),expected:c=>c.total*c.numerator/c.denominator,
 'root-floor':c=>Math.floor(Math.sqrt(c.n)),'root-tenth':c=>Math.round(10*Math.sqrt(c.n))/10,
 'square-root':c=>Math.sqrt(c.value),'cube-root':c=>Math.cbrt(c.value),
 slope:({points:[a,b]})=>(b[1]-a[1])/(b[0]-a[0]),square:c=>c.x**2,
 'angle-sum':measure((a,b)=>a+b),hypotenuse:measure((a,b)=>Math.hypot(a,b)),leg:measure((c,a)=>Math.sqrt(c*c-a*a)),
 residual:c=>c.observed-c.m*c.x-c.b
};
function numeric(s){
 const parts=s.trim().replaceAll('−','-').split('/');
 if(parts.length>2||parts.some(x=>!/^[-+]?\d+(?:\.\d+)?$/.test(x)))return NaN;
 return Number(parts[0])/Number(parts[1]??1)
}
Object.assign(formulas,{
 'one-step':c=>c.total-c.a,
 'discount-coupon':c=>c.price*.8-5,
 'composite-area':measure((a,b,base,h)=>a*b+base*h/2),
 bin:c=>c.values.filter(x=>x>=c.lo&&x<c.hi).length,
 'angle-pair':c=>c.type==='vertical'?c.a:(c.type==='complementary'?90:180)-c.a,
 'power-ratio':c=>10**c.gap,
 'missing-y':c=>c.y+Math.sqrt(c.distance**2-c.dx**2),
 'curved-volume':c=>Math.round(314*c.r**2*(c.type==='sphere'?4*c.r/3:c.type==='cone'?c.h/3:c.h))/100
});

const point=(x,y)=>'('+x+', '+y+')';
const solve={
 'ratio-text':c=>c.a+':'+c.d,
 inequality:c=>'x '+(c.more?'>':'<')+' '+c.n,
 'inequality-solution':c=>'x > '+(c.total-c.b)/c.a,
 'triangle-valid':c=>{const [x,y,z]=[c.a,c.b,c.c].sort((a,b)=>a-b);return x+y>z?'Yes':'No'},
 'number-class':c=>c.fraction||Number.isInteger(Math.sqrt(c.n))?'Rational':'Irrational',
 exponent:c=>c.base+'^('+(c.op==='multiply-powers'?c.a+c.b:c.a-c.b)+')',
 scientific:c=>{
  let mantissa=c.product?c.a*c.b:c.a+c.b,power=c.product?c.e+c.d:c.e;
  while(mantissa>=10){mantissa/=10;power++}
  return mantissa+' × 10^'+power
 },
 'system-point':c=>{const x=(c.d-c.b)/(c.m-c.n);return point(x,c.m*x+c.b)},
 'system-type':c=>c.b===c.other?'Infinitely many':'No solutions',
 'function-table':c=>c.rows.some(([x,y])=>c.rows.some(([a,b])=>x===a&&y!==b))?'Not a function: one input has two different outputs':'A function: each listed input has exactly one output',
 trend:c=>c.points.at(-1)[1]>c.points[0][1]?'Increasing at a constant rate':'Decreasing at a constant rate',
 'pythagorean-compare':c=>['Smaller','Equal','Larger'][1+Math.sign(c.a**2+c.b**2-c.c**2)],
 'scatter-trend':c=>{
  const x=mean(c.points.map(p=>p[0])),y=mean(c.points.map(p=>p[1]));
  return (sum(c.points.map(([a,b])=>(a-x)*(b-y)))>0?'Positive':'Negative')+' linear association'
 }
};
// Solve these formats from the prompt alone, including the direction of each transformation.
const fromPrompt={
 'rate-from-readings':([t,a,u,b])=>(b-a)/(u-t)+' L/min',
 'choose-units':([a,b])=>a+' ÷ '+b,
 'compare-unit-prices':([a,b,c,d])=>'Choose '+(b/a<d/c?'A':'B')+': its cost per notebook is $'+Math.min(b/a,d/c),
 'spot-reversed-rate':([d,h])=>'Divide kilometers by hours to find '+d/h+' km/hour',
 'explain-distribution':([a,b])=>'The '+b+' must also be multiplied by '+a,
 'reject-nonproportional':([a])=>'No: zero hours still costs $'+a,
 'percent-change-base':([a,b])=>'Use the original $'+a+' as the base; the increase is '+(b-a)*100/a+'%',
 'translation-vector':([x,y,a,b],s)=>point(x+(/left/.test(s)?-a:a),y+(/down/.test(s)?-b:b)),
 'quarter-turn':([x,y],s)=>s.includes('counterclockwise')?point(-y,x):point(y,-x),
 dilation:([x,y,k])=>point(x*k,y*k),
 reflection:([x,y],s)=>s.includes('y-axis')?point(-x,y):point(x,-y)
};
fromPrompt['reflection-point']=fromPrompt.reflection;
function verified(q){
 const format=fromPrompt[q.mathFormat],kind=q.check?.kind;
 if(format||solve[kind]){
  const expected=format?format(q.text.replaceAll('−','-').match(/-?\d+(?:\.\d+)?/g).map(Number),q.text):solve[kind](q.check);
  const hits=q.answers.map(x=>(kind==='triangle-valid'?x.split(/[;,: ]/)[0]:x)===expected);
  return hits.filter(Boolean).length===1&&hits[q.correct]===true
 }
 const fn=formulas[q.check?.kind];
 if(!fn)return false;
 const n=fn(q.check,q);
 const hits=q.answers.map(numeric).map(x=>Math.abs(x-n)<1e-6);
 return Number.isFinite(n)&&hits.filter(Boolean).length===1&&hits[q.correct]===true
}
globalThis.MathAnswerChecks={point,solve,fromPrompt,verified,formulas,numeric,mean,sum};
})();
