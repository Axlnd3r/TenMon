import { mkdtemp, rm, writeFile, rename } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import ffmpeg from "@ffmpeg-installer/ffmpeg";
const run = promisify(execFile);
export const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

// The compositor sends frames on changes. Preserve their wall-clock durations,
// including stationary holds, before encoding to constant-rate H.264.
export class Capture {
  frames = [];
  elapsed = 0;
  startTime = null;
  pending = [];
  async init(page) {
    this.dir = await mkdtemp(path.join(tmpdir(), "tenmon-frames-"));
    this.session = await page.context().newCDPSession(page);
    this.session.on("Page.screencastFrame", frame => {
      if (this.startTime !== null) this.frame(frame.data);
      void this.session.send("Page.screencastFrameAck", {sessionId: frame.sessionId}).catch(() => {});
    });
  }
  time() { return this.elapsed + (this.startTime === null ? 0 : (performance.now()-this.startTime)/1000); }
  frame(base64) {
    const file = 'frame-' + this.frames.length + '.jpg';
    this.frames.push({file, seconds:this.time()});
    this.pending.push(writeFile(path.join(this.dir,file), Buffer.from(base64,"base64")));
  }
  async resume() {
    const {data} = await this.session.send("Page.captureScreenshot",{format:"jpeg",quality:95});
    this.startTime = performance.now();
    this.frame(data);
    await this.session.send("Page.startScreencast",{format:"jpeg",quality:95,maxWidth:1920,maxHeight:1080,everyNthFrame:1});
  }
  async pause() {
    if (this.startTime === null) return;
    this.elapsed = this.time();
    this.startTime = null;
    await this.session.send("Page.stopScreencast");
    await Promise.all(this.pending.splice(0));
  }
  async finish(file, duration) {
    await wait(Math.max(1000,(duration-this.time())*1000));
    await this.pause();
    const lines = this.frames.flatMap((f,i) => [
      "file '"+f.file+"'",
      "duration "+((this.frames[i+1]?.seconds ?? this.elapsed)-f.seconds).toFixed(6)
    ]);
    lines.push("file '"+this.frames.at(-1).file+"'");
    await writeFile(path.join(this.dir,"frames.txt"),lines.join("\n")+"\n");
    const temp = file.replace(/\.mp4$/, ".partial.mp4");
    await run(process.env.FFMPEG_PATH || ffmpeg.path, ["-hide_banner","-loglevel","error","-y","-f","concat","-safe","1","-i","frames.txt","-an","-vf","fps=30","-c:v","libx264","-threads","4","-preset","fast","-crf","17","-pix_fmt","yuv420p","-movflags","+faststart",temp],{cwd:this.dir});
    await rename(temp,file);
  }
  async close() {
    if (this.session) await this.pause().catch(()=>{});
    if (this.dir) await rm(this.dir,{recursive:true,force:true});
  }
}
