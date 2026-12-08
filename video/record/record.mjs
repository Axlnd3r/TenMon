import path from "node:path";
import { fileURLToPath } from "node:url";
import { mkdir, writeFile } from "node:fs/promises";
import { otherScene } from "./scenes.mjs";
import { chromium } from "playwright-core";
import { Capture, wait } from "./capture.mjs";
import { Pointer, cursor } from "./pointer.mjs";

const origin = "https://tenmon-pink.vercel.app";
const lengths = {S01:18,S02:23,S03:23,S04:13,S05:28,S06:28,S07:20,S08:18,S09:18,S10:13};
const id = process.argv[2];
if (!Object.hasOwn(lengths,id)) throw Error("Pass a clip ID S01 through S10");
const activityShot = id === "S07" && process.argv.includes("--traction");
const basename = activityShot ? "S07-traction" : id === "S06" && !process.argv.includes("--create-once") ? "S06-preview" : id;
const out = fileURLToPath(new URL("../out/",import.meta.url));
await mkdir(out,{recursive:true});
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || chromium.executablePath(), headless:true});
const ctx = await browser.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1});
await ctx.addInitScript(cursor);
const page = await ctx.newPage();
page.setDefaultTimeout(65000);
page.setDefaultNavigationTimeout(90000);
const pointer = new Pointer(page), capture = new Capture();
const meta={id, urls:[], notes:[]};
async function visit(route) {
  await page.goto(new URL(route,origin).href,{waitUntil:"domcontentloaded"});
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  await page.mouse.move(pointer.x,pointer.y);
  await wait(1200);
}
async function begin(){
  meta.utc=new Date().toISOString(); meta.urls.push(page.url());
  await capture.resume();await wait(1050);
}
async function shot(){
  if(activityShot){
    await visit("/markets");
    const activity=page.getByRole("region",{name:"Market activity"});
    const counted=activity.locator("summary");
    await pointer.frame(activity,340);
    await begin();
    await pointer.hover(activity.locator(".mx-metrics"));await wait(2200);
    await pointer.click(counted);
    await activity.locator("details[open]").waitFor();
    meta.notes.push(await activity.innerText());
    return;
  }
  if(id==="S08"){
    await visit("/markets");
    const cards=page.locator(".mx-market-card");
    await cards.first().waitFor();
    const flagged=cards.filter({hasText:/buys stopped/i});
    const calling=flagged.filter({hasText:/CALLING/});
    let card=(await calling.count()?calling:flagged).first();
    if (!await card.count()) {
      const res=await page.request.get(origin+"/api/markets");
      if (!res.ok()) throw Error("Cannot verify a passing gate for the fallback");
      const {markets}=await res.json();
      const passing=markets.find(m=>m.status==="open" && !m.flag && m.regate?.verdict==="PASS");
      if (!passing) throw Error("No flagged or re-checked passing market in this read");
      card=page.locator('.mx-market-card[href="/markets/'+passing.pda+'"]');
    }
    await pointer.frame(card,300);
    await begin();await pointer.hover(card);await wait(1700);
    const dest=await card.getAttribute("href");
    await pointer.click(card);
    await capture.pause();
    await page.waitForURL(new URL(dest,origin).href);
    const gate=page.locator(".mx-gate-now");
    await gate.waitFor();
    await page.locator(".mx-candles svg").first().waitFor();
    meta.urls.push(page.url());
    meta.notes.push((await gate.innerText()).replace(/\s+/g," ").slice(0,450));
    const memo=await gate.locator("a").first().getAttribute("href",{timeout:1200}).catch(()=>null);
    if(memo)meta.urls.push(memo);
    await page.mouse.move(pointer.x,pointer.y);
    await capture.resume();await wait(1100);
    await pointer.hover(gate.getByRole("button").first());await wait(1900);
    await pointer.wheel(245);await pointer.hover(page.locator(".mx-candles svg").first());await wait(950);
    await pointer.hover(page.locator(".mx-ticket h2").first());return;
  }
  await otherScene({id,page,pointer,begin,visit,capture,meta,out,origin});
}
try {
  await capture.init(page);
  await shot();
  await capture.finish(path.join(out,basename+".mp4"),lengths[id]);
  meta.seconds=Number(capture.elapsed.toFixed(2));
  await writeFile(path.join(out,basename+".json"),JSON.stringify(meta,null,2)+"\n");
  console.log(JSON.stringify(meta));
} finally {await capture.close();await browser.close();}
