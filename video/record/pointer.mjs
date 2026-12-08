import {wait} from "./capture.mjs";

export function cursor() {
  let x = 1525, y = 840;
  const install = () => {
    const host = document.createElement("div");
    host.style.cssText = "position:fixed;inset:0;z-index:2147483647;pointer-events:none";
    const shadow = host.attachShadow({mode:"closed"});
    shadow.innerHTML = '<style>svg,i{position:absolute;left:0;top:0;pointer-events:none}i{width:26px;height:26px;margin:-13px;border:2px solid #fff;border-radius:50%;opacity:0}</style><i></i><svg width="22" height="29" viewBox="0 0 22 29"><path d="M2 2L2 23L8 17L12 26L16 24L12 15L20 15Z" fill="white" stroke="#171717" stroke-width="1.5" stroke-linejoin="round"/></svg>';
    document.documentElement.append(host);
    const arrow = shadow.querySelector("svg"), ring = shadow.querySelector("i");
    const place = () => {arrow.style.transform = 'translate('+x+'px,'+y+'px)';};
    place();
    window.addEventListener("mousemove", e=>{x=e.clientX;y=e.clientY;place();},true);
    window.addEventListener("mousedown", e=>{
      ring.style.left=e.clientX+"px";ring.style.top=e.clientY+"px";
      ring.animate([{opacity:.75,transform:"scale(.45)"},{opacity:0,transform:"scale(1.45)"}],250);
    },true);
  };
  if (document.documentElement) install(); else document.addEventListener("DOMContentLoaded",install,{once:true});
}

export class Pointer {
  x=1525; y=840;
  constructor(page){this.page=page;}
  async move(x,y) {
    const ox=this.x, oy=this.y, dx=x-ox, dy=y-oy;
    const steps=30+Math.floor(Math.random()*12);
    for(let i=1;i<=steps;i++){
      const t=(1-Math.cos(Math.PI*i/steps))/2, bow=Math.sin(Math.PI*t)*.055;
      await this.page.mouse.move(ox+dx*t-dy*bow,oy+dy*t+dx*bow);
      await wait(9+Math.random()*9);
    }
    this.x=x;this.y=y;
  }
  async wheel(delta){
    let rest=Math.round(delta);
    while(Math.abs(rest)>1){
      const dy=Math.sign(rest)*Math.min(Math.abs(rest),50+Math.floor(Math.random()*65));
      await this.page.mouse.wheel(0,dy);rest-=dy;await wait(35+Math.random()*65);
    }
    await wait(400);
  }
  async frame(locator,top=250){
    await locator.waitFor({state:"visible"});
    for(let pass=0;pass<5;pass++){
      const dy=await locator.evaluate((el,target)=>{
        const y=el.getBoundingClientRect().top-target;
        const remaining=document.documentElement.scrollHeight-innerHeight-scrollY;
        return Math.max(-scrollY,Math.min(y,remaining));
      },top);
      if(Math.abs(dy)<12)break;
      await this.wheel(dy);
    }
  }
  async hover(locator){
    const b=await locator.boundingBox();
    if(!b)throw Error("Shot target is missing");
    const x=b.x+b.width*.5,y=b.y+b.height*.5;
    if(x<0||x>=1920||y<0||y>=1080)throw Error("Shot target is outside the viewport");
    await this.move(x,y);
  }
  async click(locator){
    await this.hover(locator);await wait(560+Math.random()*560);
    await this.page.mouse.down();await this.page.mouse.up();
    await wait(850+Math.random()*300);
  }
}
