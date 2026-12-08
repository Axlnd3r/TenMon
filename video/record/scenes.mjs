import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { wait } from "./capture.mjs";

export async function otherScene({id,page,pointer,begin,visit,capture,meta,out,origin}){
  const loc = s => page.locator(s).first();
  const btn = (s,scope=page) => scope.getByRole("button",{name:s,exact:true});
  const hold = seconds => wait(seconds*1000);
  const hover = async (element,seconds) => {await pointer.hover(element);await hold(seconds);};
  if(["S01","S02","S03","S04","S10"].includes(id)) await visit("/");
  if(id==="S01"){
    await loc(".ticker .tk").waitFor();await loc("canvas.globe").waitFor();
    await begin();await hold(10);await pointer.move(1570,850);await pointer.wheel(130);
    meta.notes.push("Home headline, globe and newest-coin ticker; gentle scroll toward the gate.");return;
  }
  if(id==="S02"){
    await loc("#gate .pm-foot").waitFor();
    await pointer.frame(loc("#gate .sechd"),420);await begin();await pointer.wheel(320);
    await hover(loc(".pricesw .px"),5);await hover(loc(".pm-card .q"),3);
    await hover(loc(".pm-foot"),2);
    meta.notes.push(await loc(".pm-card").innerText());return;
  }
  if(id==="S03"){
    const status=page.locator(".qbox .lime").filter({hasText:"200 OK"}).first();
    await pointer.frame(loc("#action .aia"),230);await status.waitFor();await begin();
    await pointer.click(page.getByRole("tab",{name:"Cost data"}));
    await hover(loc(".aia-title"),3);
    await pointer.click(page.getByRole("tab",{name:"Verdict data"}));await status.waitFor();
    await hover(loc(".aia-card .yn"),3);await hover(status,2);
    meta.notes.push("Cost data, Verdict data and the real response status: "+await status.innerText());return;
  }
  if(id==="S04"){
    const sphere=loc("#coverage .cstage");
    await pointer.frame(sphere,240);await loc(".coin.FAIL").waitFor();
    const r=await sphere.boundingBox(),x=r.x+r.width*.46,y=r.y+r.height*.48;
    await pointer.move(x,y);await begin();await wait(650);await page.mouse.down();
    await pointer.move(x+90,y-30);await page.mouse.up();await hold(1);
    for(let i=0;i<3;i++){
      const target=await page.locator(".coin.FAIL").evaluateAll(coins=>{
        const visible=coins.map(coin=>{
          const r=coin.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
          return {coin,x,y,area:r.width*r.height};
        }).filter(({coin,x,y})=>y>120 && y<900 && document.elementFromPoint(x,y)?.closest(".coin")===coin);
        visible.sort((a,b)=>b.area-a.area);
        return visible[0]?.coin.getAttribute("href");
      });
      if(!target)continue;
      const item=page.locator('.coin.FAIL[href="'+target+'"]');
      await pointer.hover(item);
      const b=await item.boundingBox();
      await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:6});await wait(180);
      if(await page.locator(".ctip.show em.FAIL").isVisible()){
        meta.notes.push(await loc(".ctip.show").innerText());return;
      }
    }
    throw Error("No red-ringed coin tooltip appeared");
  }
  if(id==="S10"){
    await pointer.frame(loc("#check h2"),360);await begin();
    await hover(loc("#check h2"),4);await pointer.move(1430,830);
    meta.notes.push(await loc("#check h2").innerText());return;
  }

  async function markets(){
    const res=await page.request.get(origin+"/api/markets",{timeout:90000});
    if(!res.ok())throw Error("Markets read failed: HTTP "+res.status());
    return res.json();
  }
  if(id==="S05"||id==="S06"){
    let pool=process.env.TENMON_CLIP_POOL;
    if(id==="S06" && !pool){
      const prev=await readFile(path.join(out,"S05.json"),"utf8").catch(()=>null);
      if(prev)pool=new URL(JSON.parse(prev).urls[0]).pathname.split("/").pop();
    }
    if(!pool){
      const data=await markets();
      const coins=data.coins.filter(c=>["PASS","WARN"].includes(c.verdict)&&c.volume24hUsd>0);
      const ranked=coins.sort((a,b)=>b.volume24hUsd-a.volume24hUsd);
      const coin=ranked.find(c=>Date.now()-Date.parse(c.createdAt)>3600000) ?? ranked[0];
      if(!coin)throw Error("No PASS/WARN coin in the current board");
      pool=coin.pool;meta.notes.push(coin.symbol+" · board "+coin.verdict+" · volume "+coin.volume24hUsd+" USD at "+data.boardAt);
    }
    if(!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(pool))throw Error("Invalid pool address");
    await visit("/pool/"+pool);
    if(id==="S05"){
      const amount=page.getByRole("slider",{name:"Market size"});
      await loc(".answer .huge").waitFor();await loc(".lc svg.chart").waitFor();
      await begin();await hover(loc(".answer .huge"),2);
      await pointer.click(btn("Resolver median"));
      await hover(loc(".verdictBox .vbig"),1);
      const b=await amount.boundingBox();
      const value=Number(await amount.inputValue()),max=Number(await amount.getAttribute("max"));
      await pointer.move(b.x+8+(b.width-16)*value/max,b.y+b.height/2);
      await wait(600);await page.mouse.down();await pointer.move(b.x+b.width*.37,b.y+b.height/2);await page.mouse.up();
      await pointer.click(btn("Snap to max safe size"));await hold(2);
      meta.notes.push(await loc(".poolhead h1").innerText()+" · TenMon resolver, size slider and Snap to max safe size · "+await loc(".verdictBox .vbig").innerText());
      await pointer.frame(loc(".lc"),145);await hover(loc(".lc svg.chart"),2);return;
    }
    const create=btn("Open a gated market");
    const card=page.locator(".card").filter({has:create});
    await pointer.frame(card,210);await begin();await pointer.click(card.getByRole("button",{name:/^\+10%/}));
    await pointer.click(card.getByRole("button",{name:/^1 h$/i}));
    if(!process.argv.includes("--create-once")){
      meta.notes.push("Setup preview: +10%, 1 hour.");
      await hold(2);await hover(create,2);return;
    }
    // Reserve the single attempt before the click, including on ambiguous network results.
    const marker=path.join(out,"S06-attempt.json");
    await writeFile(marker,JSON.stringify({pool,utc:new Date().toISOString(),strike:"+10%",duration:"1 h"}),{flag:"wx"});
    const responsePromise=page.waitForResponse(r=>r.request().method()==="POST" &&
      new URL(r.url()).origin===origin && new URL(r.url()).pathname==="/api/markets",
      {timeout:90000});
    await pointer.click(create);await capture.pause();
    const response=await responsePromise;
    const result=await response.json();
    if(result.market){
      const m=result.market;
      if(!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(m.pda))throw Error("Could not identify created market");
      const dest=origin+"/markets/"+m.pda;
      meta.urls.push(dest);
      meta.notes.push("Opened "+m.name+" · "+m.dep+" tUSD · creation tx "+m.createdSig);
      await writeFile(path.join(out,"S06-result.json"),JSON.stringify({market:m.pda,transaction:m.createdSig}));
      await page.waitForURL(dest,{timeout:90000});
      const panel=page.locator(".mx-panel").filter({has:page.getByRole("heading",{name:"Sized by the gate"})});
      await panel.waitFor();await page.mouse.move(pointer.x,pointer.y);await capture.resume();
      await hold(2);await pointer.frame(panel,250);await hover(panel.getByRole("heading"),2);
    }else{
      const message=await loc(".toast").innerText();
      meta.notes.push("Creation attempt HTTP "+response.status()+": "+message);
      await capture.resume();await hover(loc(".toast"),2);
    }
    return;
  }
  if(id==="S07"){
    const data=await markets();
    const m=data.markets.find(m=>m.status==="open"&&!m.flag&&m.regate?.ok===true&&m.regate?.verdict==="PASS");
    if(!m)throw Error("No verified open, unflagged PASS market on this read");
    await visit("/markets/"+m.pda);
    const ticket=loc(".mx-ticket");
    await pointer.frame(ticket,170);
    await ticket.locator(".mx-quote strong").first().waitFor();await begin();
    await hover(btn("Get 100 test tUSD",ticket),2);
    await pointer.click(ticket.getByRole("button",{name:"Set amount to 5 tUSD"}));
    await ticket.locator(".mx-quote strong").first().waitFor();
    await hover(btn("Buy YES",ticket),2);
    meta.notes.push("Quote-only preview on "+m.sym+"; selected 5 tUSD. No faucet, signature or transaction.");return;
  }
  if(id==="S09"){
    const data=await markets();
    const m=data.markets.find(m=>m.status==="resolved"&&m.resolution?.sig);
    if(!m)throw Error("No resolved market with a resolution memo in this read");
    await visit("/markets/"+m.pda);
    const link=page.getByRole("link",{name:"Resolution memo ↗"}), evidence=page.locator("section").filter({has:link}).last();
    await link.waitFor();await begin();
    await hover(loc(".mx-market-stats"),2);await pointer.frame(evidence,240);
    await hover(evidence.getByRole("heading"),2);await hover(link,1);
    const href=await link.getAttribute("href");
    if(new URL(href).origin!=="https://explorer.solana.com"||new URL(href).searchParams.get("cluster")!=="devnet")throw Error("Expected a devnet Explorer receipt");
    meta.notes.push(m.sym+" · "+m.winner+" · resolution memo "+m.resolution.sig);
    await pointer.click(link);await capture.pause();
    await page.waitForURL(href);meta.urls.push(page.url());
    const success=page.getByText(/^(success|finalized)$/i).first();
    try {
      await success.waitFor({timeout:35000});
      await page.mouse.move(pointer.x,pointer.y);await capture.resume();await hold(2);
    } catch {
      // Keep the authentic on-chain evidence panel if the external viewer is unavailable.
      meta.notes.push("Explorer receipt unavailable at capture time.");
      await visit("/markets/"+m.pda);await pointer.frame(evidence,240);await capture.resume();
    }
    return;
  }
  throw Error("Unknown shot "+id);
}
