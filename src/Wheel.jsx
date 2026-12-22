import React from 'react';

export const prizes = ['5% OFF','10% OFF','20% OFF','25% OFF','30% OFF','50% OFF','FREE GIFT','20% OFF ON NEXT PURCHASE'];
const labels = [['5%','OFF'],['10%','OFF'],['20%','OFF'],['25%','OFF'],['30%','OFF'],['50%','OFF'],['FREE','GIFT'],['20% OFF','NEXT','PURCHASE']];
const fills = ['#a91431','#f6e5ce','#c22b45','#f6e5ce','#8b1230','#f6e5ce','#b51c39','#f6e5ce'];
const step = 360 / prizes.length;
const edge = a => [200 + 181 * Math.sin(a * Math.PI / 180), 200 - 181 * Math.cos(a * Math.PI / 180)];

export function Wheel({result, spinning}) {
  const index = result ? prizes.indexOf(result.prize) : -1;
  const labelCorrection = index < 0 ? 5 * step : 0;
  return <div className="wheel-frame" aria-label="Eight prize wheel">
    <svg className={`wheel-disc${spinning ? ' is-spinning' : ''}`} viewBox="0 0 400 400" role="img" aria-label={prizes.join(', ')}
      style={{transform:`rotate(${index < 0 ? -5 * step : 2160 - index * step}deg)`, transition: index < 0 ? 'none' : undefined}}>
      <circle cx="200" cy="200" r="199" fill="#ad7626"/>
      <circle cx="200" cy="200" r="196" fill="#fff1cb"/>
      <circle cx="200" cy="200" r="190" fill="#c99743"/>
      {prizes.map((prize, i) => {
        const [x1,y1] = edge(i*step-step/2), [x2,y2] = edge(i*step+step/2);
        return <g key={prize}>
          <path d={`M200 200 L${x1} ${y1} A181 181 0 0 1 ${x2} ${y2} Z`} fill={fills[i]} stroke="#d8ae66" strokeWidth="1.2"/>
          <g transform={`rotate(${i*step} 200 200)`}>
            <g transform={`rotate(${(i>=3 && i<=6 ? 180 : 0) + labelCorrection} 200 74)`} fill={i%2 ? '#592335' : '#fff8eb'} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="700">
              {labels[i].map((line,j) => <text key={line} x="200" y={74+(j-(labels[i].length-1)/2)*14+4} fontSize={labels[i].length===3 ? 12 : j===0 ? 20 : 11}>{line}</text>)}
            </g>
          </g>
        </g>;
      })}
      {Array.from({length:42},(_,i) => {const a=i*2*Math.PI/42; return <circle key={i} cx={200+186*Math.sin(a)} cy={200-186*Math.cos(a)} r="1.8" fill="#fff3cb"/>})}
      <circle cx="200" cy="200" r="32" fill="#b17b28"/>
      <circle cx="200" cy="200" r="28" fill="#fff3d4"/>
      <circle cx="200" cy="200" r="23" fill="#a91431"/>
      <path d="M200 183 L204 196 L217 200 L204 204 L200 217 L196 204 L183 200 L196 196 Z" fill="#ffe5ad"/>
    </svg>
    <svg className="wheel-needle" viewBox="0 0 36 46" aria-hidden="true">
      <path d="M3 6 Q18 -2 33 6 L21 39 Q18 46 15 39 Z" fill="#d6a24b" stroke="#95621c" strokeWidth="1.5"/>
      <circle cx="18" cy="10" r="4" fill="#fff0c4" stroke="#a67425"/>
    </svg>
  </div>;
}
