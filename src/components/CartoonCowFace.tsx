'use client';
import {useId} from 'react';

// Code 39: the visible tag is a demo identifier, not a live RFID record.
const patterns:Record<string,string>={'*':'nwnnwnwnn','D':'nnnnwwnnw','S':'nnwnnnwwn','0':'nnnwwnwnn','1':'wnnwnnnnw'};
function DemoBarcode(){
 let x=10;const bars:{x:number;width:number}[]=[];
 for(const ch of '*DS001*'){
  Array.from(patterns[ch]).forEach((c,i)=>{const width=c==='w'?3:1;if(i%2===0)bars.push({x,width});x+=width;});
  x++;
 }
 return <svg x="9" y="53" width="106" height="36" viewBox={`0 0 ${x+9} 30`} preserveAspectRatio="none" aria-hidden="true"><rect width={x+9} height="30" fill="#fffdf3"/>{bars.map((bar,i)=><rect key={i} x={bar.x} y="2" width={bar.width} height="26" fill="#25241f"/>)}</svg>;
}

export default function CartoonCowFace({label}:{label:string}){
 const id=useId();
 const paint=(name:string)=>`url(#${id}-${name})`;
 return <div className="cartoon-cow-face" role="img" aria-label={label}>
  <svg className="cartoon-cow-art" viewBox="0 0 800 636" preserveAspectRatio="xMidYMax meet" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
   <defs>
    <linearGradient id={id+'-fur'} x1=".12" y1="0" x2=".85" y2="1"><stop stopColor="#fffefd"/><stop offset=".65" stopColor="#fff8f2"/><stop offset="1" stopColor="#e8dcd7"/></linearGradient>
    <linearGradient id={id+'-spot'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#494a48"/><stop offset=".55" stopColor="#363b38"/><stop offset="1" stopColor="#232d29"/></linearGradient>
    <linearGradient id={id+'-ear'} x1="0" y1="0" x2=".3" y2="1"><stop stopColor="#edb1c1"/><stop offset="1" stopColor="#c88097"/></linearGradient>
    <linearGradient id={id+'-horn'} x1="0" y1="0" x2=".4" y2="1"><stop stopColor="#fff2d3"/><stop offset="1" stopColor="#cba982"/></linearGradient>
    <linearGradient id={id+'-nose'} x1="0" y1="0" x2=".3" y2="1"><stop stopColor="#ffd6de"/><stop offset=".55" stopColor="#f0a8bb"/><stop offset="1" stopColor="#d18da4"/></linearGradient>
    <radialGradient id={id+'-iris'}><stop stopColor="#5a483e"/><stop offset="1" stopColor="#242924"/></radialGradient>
    <radialGradient id={id+'-cheek'}><stop stopColor="#f0a3b3" stopOpacity=".64"/><stop offset="1" stopColor="#f0a3b3" stopOpacity="0"/></radialGradient>
    <clipPath id={id+'-head'}><path d="M400 109 C303 103 222 133 189 214 C155 287 167 394 199 470 C227 548 289 615 400 622 C511 615 573 548 601 470 C633 394 645 287 611 214 C578 133 497 103 400 109Z"/></clipPath>
   </defs>
   <g className="cartoon-cow-tilt">
    {/* One face, no neck, torso or legs. */}
    <g stroke="#45423e" strokeWidth="5" strokeLinejoin="round">
     <path d="M266 165 C218 141 199 77 239 32 C242 83 277 95 311 123Z" fill={paint('horn')}/>
     <path d="M534 165 C582 141 601 77 561 32 C558 83 523 95 489 123Z" fill={paint('horn')}/>
     <path d="M224 228 C171 158 98 153 34 190 C22 255 81 324 150 320 C190 319 224 290 243 260Z" fill={paint('spot')}/>
     <path d="M576 228 C629 158 702 153 766 190 C778 255 719 324 650 320 C610 319 576 290 557 260Z" fill={paint('spot')}/>
     <path d="M206 244 C160 193 100 181 56 203 C69 250 112 292 158 286 C177 284 191 267 206 244Z" fill={paint('ear')} stroke="none"/>
     <path d="M594 244 C640 193 700 181 744 203 C731 250 688 292 642 286 C623 284 609 267 594 244Z" fill={paint('ear')} stroke="none"/>
     <path d="M400 109 C303 103 222 133 189 214 C155 287 167 394 199 470 C227 548 289 615 400 622 C511 615 573 548 601 470 C633 394 645 287 611 214 C578 133 497 103 400 109Z" fill={paint('fur')}/>
    </g>
    <g clipPath={paint('head')}>
     <path d="M167 133 C237 115 334 105 326 176 C321 215 272 230 290 272 C312 328 235 350 165 327Z" fill={paint('spot')}/>
     <path d="M629 143 C558 124 498 141 501 198 C505 239 564 248 554 293 C541 342 604 371 653 347Z" fill={paint('spot')}/>
     <path d="M341 112 Q400 97 449 120 Q420 143 395 157 Q367 141 341 112Z" fill="#fffdfa" opacity=".7"/>
     <ellipse cx="233" cy="417" rx="65" ry="47" fill={paint('cheek')}/>
     <ellipse cx="567" cy="417" rx="65" ry="47" fill={paint('cheek')}/>
    </g>
    <g stroke="#45423e" strokeWidth="4" strokeLinecap="round" fill="none">
     <path d="M249 295 Q277 278 308 292"/><path d="M492 292 Q523 278 551 295"/>
    </g>
    {[278,522].map(x=><g key={x}>
     <ellipse cx={x} cy="345" rx="42" ry="51" fill="#fffdf9" stroke="#45423e" strokeWidth="4"/>
     <g className="cartoon-cow-pupil">
      <ellipse cx={x} cy="348" rx="29" ry="37" fill={paint('iris')}/>
      <ellipse cx={x} cy="348" rx="17" ry="25" fill="#202722"/>
      <circle cx={x-9} cy="335" r="10" fill="#fff" opacity=".96"/><circle cx={x+10} cy="359" r="4" fill="#fff" opacity=".68"/>
     </g>
    </g>)}
    <path d="M260 438 C295 411 350 417 400 419 C450 417 505 411 540 438 C579 470 578 536 544 567 C508 601 448 607 400 607 C352 607 292 601 256 567 C222 536 221 470 260 438Z" fill={paint('nose')} stroke="#9e6277" strokeWidth="4"/>
    <path d="M276 452 Q400 425 524 452" stroke="#fff4f5" strokeWidth="9" strokeLinecap="round" opacity=".48" fill="none"/>
    <ellipse cx="327" cy="496" rx="24" ry="15" transform="rotate(-17 327 496)" fill="#975d70"/>
    <ellipse cx="473" cy="496" rx="24" ry="15" transform="rotate(17 473 496)" fill="#975d70"/>
    <path d="M365 551 Q400 576 435 551" stroke="#8f5067" strokeWidth="5" strokeLinecap="round" fill="none"/>
    <path d="M301 514 q5 6 12 8 M487 522 q7 -2 12 -8" stroke="#bc7b90" strokeWidth="3" strokeLinecap="round" fill="none"/>
    {/* Single yellow tag pinned onto the viewer-right ear. */}
    <g transform="translate(649 233) rotate(8)">
     <path d="M30 0 H94 L124 31 V120 Q124 130 114 130 H10 Q0 130 0 120 V31Z" fill="#f6ce58" stroke="#ae8432" strokeWidth="3"/>
     <circle cx="62" cy="15" r="7" fill="#aa8738" stroke="#fbe6a2" strokeWidth="2"/>
     <text x="62" y="36" textAnchor="middle" fontFamily="Arial,sans-serif" fontWeight="800" fontSize="17" fill="#4b3921">RFID</text>
     <text x="62" y="48" textAnchor="middle" fontFamily="Arial,sans-serif" fontSize="9" fontWeight="700" fill="#4b3921">DEMO</text>
     <DemoBarcode/>
     <text x="62" y="109" textAnchor="middle" fontFamily="Arial,sans-serif" fontWeight="800" fontSize="16" fill="#403420">DS001</text>
    </g>
   </g>
  </svg>
 </div>;
}
