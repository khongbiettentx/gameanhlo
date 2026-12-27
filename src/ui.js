// Giao diện DOM phủ lên canvas (khung 1280x720, tự co giãn khớp với Phaser FIT)
import { LEVELS, TOPICS, VOCAB, loadCustom } from './vocab'
import { HEROES } from './characters'
import { speak } from './speech'
import storage from './storage'
import progress from './progress'
import audio from './audio'

const CSS = `
#ui{position:fixed;left:0;top:0;width:1280px;height:720px;transform-origin:0 0;pointer-events:none;
 font-family:'Segoe UI',Roboto,Arial,sans-serif;color:#f4efe2;user-select:none;z-index:10}
#ui *{box-sizing:border-box}
#ui .hidden{display:none!important}
#ui button{font-family:inherit;cursor:pointer;pointer-events:auto;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.panel{background:linear-gradient(180deg,rgba(16,22,30,.9),rgba(10,14,20,.88));border:2px solid #cfa346;border-radius:8px;box-shadow:inset 0 0 0 1px rgba(255,228,148,.22),0 8px 28px rgba(0,0,0,.58)}
/* HUD cổ trang + thanh máu viền rồng/hoa văn & tàn máu giảm dần */
#hud{position:absolute;left:0;top:0;width:100%;height:124px}
.hpwrap{position:absolute;top:16px;width:458px}
.hpwrap.l{left:36px}.hpwrap.r{right:36px;text-align:right}
.hpname{font-family:'Noto Serif',Georgia,serif;font-size:19px;font-weight:700;letter-spacing:.4px;color:#fff2cc;text-shadow:0 2px 5px #000,0 0 8px rgba(216,178,74,.35);margin-bottom:5px;display:flex;align-items:center;gap:8px}
.hpwrap.r .hpname{justify-content:flex-end}
.hpframe{position:relative;padding:4px;border-radius:5px;background:linear-gradient(180deg,#5c4014 0%,#2b1c08 50%,#4d3410 100%);border:2px solid #e6be5c;box-shadow:inset 0 0 0 1px #8c621d,0 4px 14px rgba(0,0,0,.65)}
.hpframe::before,.hpframe::after{content:'';position:absolute;top:-5px;bottom:-5px;width:14px;border:2px solid #f0cb6e;background:radial-gradient(circle,#ffea9c 15%,#8a5d16 70%,#2a1906 100%);pointer-events:none;z-index:3}
.hpframe::before{left:-7px;border-radius:6px 2px 2px 6px}
.hpframe::after{right:-7px;border-radius:2px 6px 6px 2px}
.hpcrest{position:absolute;top:-11px;width:46px;height:16px;z-index:4;pointer-events:none;filter:drop-shadow(0 2px 3px rgba(0,0,0,.75))}
.hpwrap.l .hpcrest{left:8px}.hpwrap.r .hpcrest{right:8px;transform:scaleX(-1)}
.hpbar{height:24px;background:linear-gradient(180deg,#090c11,#161b24);border:1px solid #6b4e1a;border-radius:3px;overflow:hidden;position:relative;box-shadow:inset 0 2px 6px rgba(0,0,0,.85)}
.hpdmg,.hpfill{position:absolute;top:0;bottom:0;width:100%}
.hpwrap.l .hpdmg,.hpwrap.l .hpfill{left:0}
.hpwrap.r .hpdmg,.hpwrap.r .hpfill{right:0}
.hpdmg{background:linear-gradient(180deg,#fff2a6 0%,#f0b028 55%,#b86d10 100%);transition:width .78s cubic-bezier(.22,1,.36,1) .28s;z-index:1}
.hpdmg.instant{transition:none}
.hpfill{transition:width .16s ease-out;background:linear-gradient(180deg,#7dff9e 0%,#2eb854 50%,#1b7a35 100%);box-shadow:inset 0 1px 0 rgba(255,255,255,.4);z-index:2}
.hpwrap.r .hpfill{background:linear-gradient(180deg,#ff8070 0%,#d12f28 52%,#871515 100%)}
.hpbar::after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 44px,rgba(255,220,120,.14) 44px 46px);z-index:3;pointer-events:none}
.hptext{position:absolute;inset:0;text-align:center;font-size:14px;line-height:22px;font-weight:700;letter-spacing:.4px;color:#fff;text-shadow:0 1px 3px #000,0 0 6px #000;z-index:4}
@keyframes hpshake{0%,100%{transform:translateX(0)}25%{transform:translateX(-5px)}50%{transform:translateX(4px)}75%{transform:translateX(-2px)}}
.hpframe.hit-shake{animation:hpshake .22s ease}
/* Thanh Nộ (Rage), Nút Tuyệt Kỹ & Trạng thái */
#ragewrap{position:absolute;left:36px;top:76px;width:270px;display:flex;align-items:center;gap:8px;pointer-events:auto}
#ragebar{flex:1;height:14px;background:rgba(10,14,20,.9);border:1.5px solid #c97a2b;border-radius:7px;overflow:hidden;position:relative;box-shadow:0 2px 8px rgba(0,0,0,.6)}
#ragefill{height:100%;width:0%;background:linear-gradient(90deg,#f57c00,#ffca28,#fff176);transition:width .22s ease-out}
#ragetext{position:absolute;inset:0;font-size:10px;line-height:12px;text-align:center;font-weight:800;color:#fff;text-shadow:0 1px 2px #000}
#ultbtn{padding:3px 10px;border-radius:7px;border:1.5px solid #6c7d8f;background:#1b2633;color:#98a6b5;font-size:12px;font-weight:800;white-space:nowrap;transition:transform .15s,box-shadow .15s}
#ultbtn.ready{background:linear-gradient(180deg,#d9480f,#8f1d0b);border-color:#fff0a6;color:#fff8d6;box-shadow:0 0 14px rgba(255,152,0,.85);animation:parrypulse .55s ease-in-out infinite alternate}
#ultbtn:disabled{cursor:default}
#statuses{position:absolute;left:36px;top:132px;display:flex;gap:6px;pointer-events:none}
.stbadge{padding:2px 9px;border-radius:10px;font-size:12px;font-weight:800;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.5)}
.stbadge.poison{background:rgba(36,92,38,.92);border:1px solid #69f0ae;color:#b9f6ca}
.stbadge.ward{background:rgba(28,62,110,.92);border:1px solid #64b5f6;color:#bbdefb}
#score{position:absolute;left:50%;top:10px;transform:translateX(-50%);padding:5px 18px;text-align:center;min-width:196px}
#stagebadge{display:inline-block;font-family:'Noto Serif',Georgia,serif;background:linear-gradient(180deg,#b82925,#751414);border:1px solid #f0cb6e;color:#fff0b3;font-size:13px;font-weight:700;padding:2px 12px;border-radius:12px;margin-bottom:2px;letter-spacing:.6px;box-shadow:0 2px 6px rgba(0,0,0,.5)}
#scoreline{font-size:13px;color:#d6ccb4}
#score b{font-family:'Noto Serif',Georgia,serif;font-size:22px;color:#ffd954;margin-left:6px}
#combo{font-size:14px;color:#9fe8ff;min-height:18px;font-weight:700}
/* toast phiên âm, banner cặp đấu & banner chuyển ải */
#matchup{position:absolute;left:36px;top:102px;padding:4px 14px;border-radius:6px;background:rgba(14,20,28,.88);border:1px solid #cfa346;font-family:'Noto Serif',Georgia,serif;font-size:14px;font-weight:700;color:#ffe694;letter-spacing:.3px;box-shadow:0 3px 10px rgba(0,0,0,.5);white-space:nowrap}
#toast{position:absolute;left:50%;top:114px;transform:translateX(-50%);padding:6px 20px;text-align:center;min-width:280px;max-width:600px}
#toast .w{font-family:'Noto Serif',Georgia,serif;font-size:24px;font-weight:700;color:#ffe38a}
#toast .p{font-size:15px;color:#9fe8ff}
#toast .m{font-size:15px}
#banner{position:absolute;left:50%;top:170px;transform:translateX(-50%);padding:12px 32px;text-align:center;font-family:'Srisakdi','Charm','Noto Serif',Georgia,serif;font-size:30px;font-weight:700;color:#ffe694;letter-spacing:.6px;text-shadow:0 3px 8px #000}
/* khu hỏi đáp cố định phía dưới — nhịp độ cao */
#quiz{position:absolute;left:36px;right:36px;bottom:12px;height:118px;padding:8px 14px 10px}
#timerbar{height:8px;background:rgba(255,255,255,.15);border-radius:4px;overflow:hidden}
#timerfill{height:100%;width:100%;background:#5be37d;transition:background .2s}
#qrow{display:flex;align-items:center;justify-content:space-between;gap:10px;height:34px;margin-top:4px}
#qtext{font-size:21px;font-weight:700;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#qtext small{font-size:15px;color:#bcb8a8;font-weight:400}
#qcue{font-size:13px;font-weight:800;padding:2px 10px;border-radius:10px;white-space:nowrap;letter-spacing:.4px}
#qcue:empty{display:none}
#qcue.combo{background:rgba(94,200,255,.18);border:1px solid #5ec8ff;color:#bff0ff}
#qcue.parry{background:linear-gradient(180deg,#a87810,#6e4906);border:1px solid #fff0a6;color:#fff6cc;box-shadow:0 0 12px rgba(255,217,84,.65);animation:parrypulse .55s ease-in-out infinite alternate}
#qcue.boss{background:linear-gradient(180deg,#9c1438,#52081b);border:1.5px solid #ff8aa8;color:#ffe0e8;box-shadow:0 0 14px rgba(255,64,110,.8);animation:parrypulse .45s ease-in-out infinite alternate}
#itembar{position:absolute;left:0;top:-44px;display:flex;gap:8px;pointer-events:auto}
.itembtn{padding:6px 12px;border-radius:7px;border:1.5px solid #cfa346;background:rgba(18,26,38,.94);color:#ffe694;font-size:13px;font-weight:700;box-shadow:0 3px 10px rgba(0,0,0,.55)}
.itembtn:hover:not(:disabled){background:#2d3d4f;border-color:#ffd954}
.itembtn:disabled{opacity:.45;cursor:default}
.itembtn.armed{background:rgba(28,62,110,.95);border-color:#82b1ff;color:#e3f2fd}
@keyframes parrypulse{0%{transform:scale(1)}100%{transform:scale(1.06)}}
#timernum{font-size:22px;font-weight:700;color:#ffd34a;min-width:64px;text-align:right}
#opts{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
.opt{height:48px;border:2px solid #6c7d8f;border-radius:8px;background:#22303f;color:#f4efe2;font-size:17px;line-height:1.1;
 display:flex;align-items:center;gap:8px;padding:0 10px;text-align:left}
.opt:hover:not(:disabled){border-color:#ffd34a;background:#2e4157}
.opt i{font-style:normal;font-weight:800;background:#d8b24a;color:#1a1208;border-radius:5px;min-width:26px;height:26px;display:grid;place-items:center}
.opt.ok{background:#1f6b3a;border-color:#5be37d}
.opt.bad{background:#7d2424;border-color:#ff6a6a}
.opt:disabled{cursor:default}
/* overlay chung */
.overlay{position:absolute;inset:0;pointer-events:none}
.card{position:absolute;padding:18px 22px;pointer-events:auto}
h1{margin:0 0 2px;font-family:'Srisakdi','Charm','Noto Serif',Georgia,serif;font-size:36px;color:#ffd954;text-align:center;text-shadow:0 3px 0 #4a2e06,0 0 12px rgba(255,217,84,.25)}
.sub{text-align:center;color:#bcd;margin-bottom:10px;font-size:14px}
.sec{font-size:13px;font-weight:700;color:#d8b24a;text-transform:uppercase;letter-spacing:.6px;margin:8px 0 6px}
.btn{display:block;width:100%;margin:6px 0;padding:10px;font-size:17px;border-radius:8px;border:2px solid #6c7d8f;background:#22303f;color:#f4efe2}
.btn:hover{border-color:#ffd34a}
.btn.primary{background:#a32525;border-color:#ffd34a;font-weight:700;font-size:19px}
.btn.alt{font-size:15px}
/* menu: chọn tướng + cấp độ */
#menu .card{left:360px;top:18px;width:560px}
#heroes{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.hcard{border:2px solid #556677;border-radius:8px;background:#192533;color:#f4efe2;padding:8px 6px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:3px}
.hcard:hover{border-color:#ffd34a;background:#233346}
.hcard.sel{border-color:#ffd34a;background:#2d3d28;box-shadow:0 0 12px rgba(255,211,74,.35)}
.himg{width:64px;height:70px;object-fit:contain}
.hname{font-size:15px;font-weight:800;color:#fff}
.hdesc{font-size:11px;color:#b8c7d4}
.hstat{font-size:12px;color:#ffe38a;font-weight:700}
.hskill{font-size:12px;font-weight:700;margin-top:2px}
#lvls{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.lvl{padding:8px 6px;font-size:13px;border-radius:8px;border:2px solid #6c7d8f;background:#22303f;color:#f4efe2;text-align:center}
.lvl:hover{border-color:#ffd34a}
.lvl.sel{border-color:#ffd34a;background:#3b4c2a;font-weight:700}
.lvl.full{grid-column:1 / -1;padding:7px}
/* modal tự nhập */
#custom{background:rgba(0,0,0,.6);pointer-events:auto}
#custom .card{left:330px;top:90px;width:620px}
#custom textarea{width:100%;height:240px;resize:none;background:#0f1722;color:#f4efe2;border:2px solid #6c7d8f;border-radius:8px;padding:10px;font-size:16px;font-family:Consolas,monospace}
#cerr{color:#ff9a9a;min-height:20px;font-size:14px;margin:4px 0}
.row{display:flex;gap:10px}.row .btn{margin:4px 0}
/* kết quả */
#result .card{left:260px;top:24px;width:760px;max-height:380px;overflow:hidden}
#result h1.lose{color:#ff8a8a}
#stats{display:flex;justify-content:center;gap:24px;margin:6px 0 8px;font-size:15px}
#stats b{color:#ffd34a;font-size:20px}
#wrong{max-height:118px;overflow:auto;border:1px solid #445;border-radius:6px;padding:4px 8px;font-size:15px}
#wrong .it{display:flex;gap:10px;align-items:center;padding:3px 0;border-bottom:1px dashed #334}
#wrong .it b{color:#ffe38a;min-width:130px}#wrong .it em{color:#9fe8ff;font-style:normal;min-width:120px}
#wrong .it button{background:none;border:none;font-size:16px;color:#fff}
#result .row{margin-top:8px}
/* nút Về Sơn Môn nhỏ gọn */
.back-sm{padding:5px 12px;font-size:13px;border-radius:6px;border:1px solid #cfa346;background:rgba(18,26,38,.9);color:#ffe694;font-weight:700}
.back-sm:hover{background:#342612;border-color:#ffd954}
#audiobar{position:absolute;right:154px;top:82px;z-index:45;display:flex;gap:6px;pointer-events:auto}
.audiobtn{padding:5px 10px;font-size:12px;border-radius:6px;border:1px solid #cfa346;background:rgba(18,26,38,.9);color:#ffe694;font-weight:700;transition:opacity .15s,border-color .15s}
.audiobtn:hover{background:#342612;border-color:#ffd954}
.audiobtn.off{opacity:.58;border-color:#6c7d8f;color:#aeb8c2}
#hudback{position:absolute;right:36px;top:82px;pointer-events:auto}
.headrow{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:4px}
.headrow h1{text-align:left;font-size:30px;margin:0}
/* sảnh chờ Sơn Môn — bản đồ tương tác phủ kín 1280x720 */
#lobby{pointer-events:auto;overflow:hidden;background:#95b3bd}
#lobbymap{position:absolute;inset:0;width:1280px;height:720px;object-fit:cover;display:block;pointer-events:none}
#lobbyfx{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:2}
/* mây trôi trên bản đồ */
.lcloud{position:absolute;border-radius:999px;background:radial-gradient(ellipse at center,rgba(255,253,245,.55) 0%,rgba(235,244,242,.26) 48%,rgba(235,244,242,0) 74%);filter:blur(6px);will-change:transform;animation:lcloudmove linear infinite}
@keyframes lcloudmove{0%{transform:translate3d(-380px,0,0)}100%{transform:translate3d(1660px,0,0)}}
/* lá trúc rơi nhẹ theo gió */
.lleaf{position:absolute;top:-30px;width:18px;height:7px;border-radius:80% 0 80% 0;opacity:.78;will-change:transform;animation:lleaffall linear infinite}
@keyframes lleaffall{
 0%{transform:translate3d(0,0,0) rotate(0deg) scaleY(1);opacity:0}
 8%{opacity:.82}
 35%{transform:translate3d(-65px,245px,0) rotate(135deg) scaleY(.45)}
 68%{transform:translate3d(-110px,510px,0) rotate(260deg) scaleY(.95)}
 92%{opacity:.78}
 100%{transform:translate3d(-175px,760px,0) rotate(390deg) scaleY(.5);opacity:0}
}
/* góc trên: ảnh tướng bên trái, số liệu bên phải, tiêu đề mảnh ở giữa */
#lobbytitle{position:absolute;left:50%;top:8px;transform:translateX(-50%);z-index:5;padding:3px 22px;border-radius:20px;background:linear-gradient(180deg,rgba(18,22,28,.86),rgba(10,13,18,.82));border:1.5px solid #e6be5c;box-shadow:0 4px 14px rgba(0,0,0,.5);font-family:'Srisakdi','Charm','Noto Serif',Georgia,serif;font-size:22px;font-weight:700;color:#ffe694;letter-spacing:.6px;white-space:nowrap;pointer-events:none;text-shadow:0 2px 4px #000}
#lobbyhero{position:absolute;left:18px;top:14px;z-index:6;display:flex;align-items:center;gap:10px;padding:6px 14px 6px 8px;border-radius:12px;background:linear-gradient(180deg,rgba(18,24,33,.92),rgba(10,14,20,.88));border:2px solid #e6be5c;box-shadow:inset 0 0 0 1px rgba(255,228,148,.22),0 6px 18px rgba(0,0,0,.55);color:#f4efe2;text-align:left;transition:transform .16s,border-color .16s,box-shadow .16s}
#lobbyhero:hover,#lobbyhero:active{transform:scale(1.04);border-color:#fff0a6;box-shadow:0 0 18px rgba(255,217,84,.45),0 6px 18px rgba(0,0,0,.6)}
.lh-frame{width:58px;height:58px;border-radius:8px;background:radial-gradient(circle at 50% 60%,rgba(255,220,128,.25),rgba(12,18,26,.9));border:1.5px solid #cfa346;display:grid;place-items:center;overflow:hidden;flex-shrink:0}
.lh-frame img{width:54px;height:54px;object-fit:contain}
.lh-info{display:flex;flex-direction:column;gap:2px}
.lh-tag{font-size:11px;color:#c9b88a;text-transform:uppercase;letter-spacing:.6px}
.lh-name{font-family:'Noto Serif',Georgia,serif;font-size:18px;font-weight:700;color:#fff2cc;line-height:1.1}
.lh-stat{font-size:12px;color:#ffd954;font-weight:700}
#lobbystat{position:absolute;right:18px;top:14px;z-index:6;display:flex;align-items:center;gap:14px;padding:10px 18px;border-radius:12px;background:linear-gradient(180deg,rgba(18,24,33,.92),rgba(10,14,20,.88));border:2px solid #e6be5c;box-shadow:inset 0 0 0 1px rgba(255,228,148,.22),0 6px 18px rgba(0,0,0,.55);pointer-events:none}
.ls-item{display:flex;flex-direction:column;align-items:center;min-width:86px}
.ls-item span{font-size:12px;color:#d6ccb4;letter-spacing:.3px}
.ls-item b{font-family:'Noto Serif',Georgia,serif;font-size:22px;line-height:1.1;color:#7dff9e;text-shadow:0 2px 4px #000}
.ls-item.revenge b{color:#ff8a66}
.ls-sep{width:1px;height:32px;background:linear-gradient(180deg,transparent,#cfa346,transparent)}
/* 4 công trình tương tác trên bản đồ */
.spot{position:absolute;z-index:4;background:transparent;border:none;padding:0;outline:none;cursor:pointer;pointer-events:auto;display:flex;flex-direction:column;align-items:center;justify-content:flex-end}
.spot-glow{position:absolute;inset:8%;border-radius:50%;background:radial-gradient(ellipse at center,var(--glow,rgba(255,217,84,.55)) 0%,rgba(255,217,84,0) 70%);opacity:0;transform:scale(.92);transition:opacity .24s ease,transform .24s ease;pointer-events:none}
.spot:hover .spot-glow,.spot:focus-visible .spot-glow,.spot:active .spot-glow{opacity:1;transform:scale(1.06)}
.sign-bob{position:relative;display:flex;flex-direction:column;align-items:center;animation:signbob 3.1s ease-in-out infinite;will-change:transform}
@keyframes signbob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
.sign{position:relative;padding:7px 20px;border-radius:7px;background:linear-gradient(180deg,#3d2612 0%,#1f1309 55%,#2e1b0c 100%);border:2px solid #e6be5c;box-shadow:inset 0 0 0 1px rgba(255,226,140,.35),0 6px 16px rgba(0,0,0,.7);color:#fff2cc;font-family:'Noto Serif',Georgia,serif;font-size:19px;font-weight:700;letter-spacing:.5px;white-space:nowrap;text-shadow:0 2px 4px #000;transition:transform .2s cubic-bezier(.22,1,.36,1),box-shadow .2s ease,border-color .2s ease,background .2s ease}
.sign::before,.sign::after{content:'';position:absolute;top:50%;transform:translateY(-50%);width:6px;height:6px;border-radius:50%;background:#ffd954;box-shadow:0 0 4px #000}
.sign::before{left:6px}.sign::after{right:6px}
.spot.primary .sign{background:linear-gradient(180deg,#8f1f1f 0%,#521010 58%,#731818 100%);border-color:#ffd954}
.spot-count{display:inline-block;margin-left:7px;padding:1px 7px;border-radius:10px;background:#b82525;border:1px solid #ffd954;font-family:'Segoe UI',sans-serif;font-size:12px;font-weight:800;color:#fff0b3;vertical-align:middle}
.spot:hover .sign,.spot:focus-visible .sign,.spot:active .sign{transform:scale(1.12);border-color:#fff4b8;box-shadow:0 0 22px var(--glow,rgba(255,217,84,.85)),0 0 8px #fff2a6,0 8px 20px rgba(0,0,0,.75)}
.spot:hover .sign-bob,.spot:focus-visible .sign-bob{animation-play-state:paused}
.spot-tip{margin-top:6px;padding:5px 13px;border-radius:6px;background:rgba(12,17,24,.92);border:1px solid #cfa346;color:#f5ebd0;font-size:13px;font-weight:600;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,.65);opacity:0;transform:translateY(4px);transition:opacity .2s ease,transform .2s ease;pointer-events:none}
.spot:hover .spot-tip,.spot:focus-visible .spot-tip,.spot:active .spot-tip{opacity:1;transform:translateY(0)}
#lobbymsg{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);z-index:7;padding:8px 20px;border-radius:8px;background:rgba(14,20,28,.92);border:1.5px solid #e6be5c;color:#ffe694;font-size:14px;font-weight:600;box-shadow:0 6px 18px rgba(0,0,0,.6);white-space:nowrap;pointer-events:none}
#lobbymsg:empty{display:none}
/* Luyện Công — thẻ lật 3D trên nền đình trúc bg_training.webp */
#practice{pointer-events:auto;background:linear-gradient(rgba(10,14,20,.26),rgba(10,14,20,.38)),url(images/bg_training.webp) center/cover no-repeat}
#practice .card{left:340px;top:24px;width:600px;padding:16px 22px;background:linear-gradient(180deg,rgba(16,22,30,.86),rgba(10,14,20,.84))}
#pdecks{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 8px}
.pdeck{padding:5px 11px;font-size:13px;border-radius:6px;border:1px solid #6c7d8f;background:#1d2a38;color:#e8e2d5}
.pdeck:hover{border-color:#ffd954}
.pdeck.sel{background:#3b4c2a;border-color:#ffd954;color:#fff;font-weight:700}
.topics{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 8px}
.tbtn{padding:4px 10px;font-size:12px;border-radius:14px;border:1px solid #556677;background:#192533;color:#d6ccb4}
.tbtn:hover{border-color:#ffd954;color:#fff}
.tbtn.sel{background:#5a3b14;border-color:#ffd954;color:#fff2cc;font-weight:700}
#pmeta{display:flex;justify-content:space-between;align-items:center;font-size:13px;color:#c9d3de;margin-bottom:8px}
#pmeta b{color:#ffd954}
.fc-wrap{perspective:1000px;height:218px;margin-bottom:10px}
.fc-card{position:relative;width:100%;height:100%;transform-style:preserve-3d;transition:transform .46s cubic-bezier(.22,1,.36,1);cursor:pointer;pointer-events:auto}
.fc-card.flipped{transform:rotateY(180deg)}
.fc-face{position:absolute;inset:0;backface-visibility:hidden;border-radius:10px;border:2px solid #cfa346;background:linear-gradient(180deg,#1c2836,#101721);padding:16px 20px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;box-shadow:inset 0 0 24px rgba(0,0,0,.45)}
.fc-back{transform:rotateY(180deg);background:linear-gradient(180deg,#242018,#15120d);border-color:#f0cb6e}
.fc-badge{position:absolute;top:10px;right:12px;font-size:12px;padding:2px 9px;border-radius:10px;border:1px solid #667;color:#aab}
.fc-badge.ok{background:#1b5230;border-color:#5be37d;color:#a8ffbe;font-weight:700}
.fc-en{font-family:'Noto Serif',Georgia,serif;font-size:38px;font-weight:700;color:#ffe694}
.fc-ipa{font-size:17px;color:#9fe8ff}
.fc-vi{font-family:'Noto Serif',Georgia,serif;font-size:32px;font-weight:700;color:#fff2cc;text-align:center}
.fc-sub{font-size:15px;color:#9fe8ff}
.fc-stat{font-size:13px;color:#c7bba0;margin-top:2px}
.fc-hint{position:absolute;bottom:8px;font-size:12px;color:#8e9cac}
.fc-speak{margin-top:4px;padding:5px 14px;border-radius:16px;border:1px solid #cfa346;background:#253445;color:#fff2cc;font-size:14px}
.fc-speak:hover{background:#334960;border-color:#ffd954}
.pnav{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:8px}
.pmark{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.btn.okbtn{background:linear-gradient(180deg,#257a42,#18522c);border-color:#5be37d;font-weight:700}
.btn.badbtn{background:linear-gradient(180deg,#8c2a2a,#5c1919);border-color:#ff7a7a;font-weight:700}
`

function h(tag, cls, text) {
	const e = document.createElement(tag)
	if (cls) e.className = cls
	if (text != null) e.textContent = text
	return e
}

export default class UI {
	// handlers: onSelectHero(heroId), onStart(levelId, heroId), onCustomPlay(text), onAnswer(i), onReplay(), onMenu()
	constructor(handlers, { customCount = 0, heroPreviews = {} } = {}) {
		this.h = handlers
		this.level = 'easy'
		this.heroId = HEROES[0].id
		this.customCount = customCount
		this.heroPreviews = heroPreviews

		const style = document.createElement('style')
		style.textContent = CSS
		document.head.appendChild(style)
		this.root = h('div')
		this.root.id = 'ui'
		document.body.appendChild(this.root)

		this.buildHUD()
		this.buildQuiz()
		this.buildLobby()
		this.buildMenu()
		this.buildPractice()
		this.buildCustom()
		this.buildResult()
		this.buildAudioBar()

		const unlockAudio = () => audio.unlock()
		window.addEventListener('pointerdown', unlockAudio, { once: true })
		window.addEventListener('keydown', unlockAudio, { once: true })

		window.addEventListener('resize', () => this.fit())
		window.addEventListener('orientationchange', () => {
			this.fit()
			setTimeout(() => this.fit(), 180)
		})
		this.fit()
		window.addEventListener('keydown', (e) => {
			if (e.target.tagName === 'TEXTAREA') return
			if (!this.practice.classList.contains('hidden')) {
				if (e.code === 'Space') {
					e.preventDefault()
					this.flipCard()
				} else if (e.key === 'ArrowRight') this.stepPractice(1)
				else if (e.key === 'ArrowLeft') this.stepPractice(-1)
				return
			}
			if (this.quiz.classList.contains('hidden')) return
			const k = e.key.toLowerCase()
			if (e.code === 'Space') {
				e.preventDefault()
				if (this.h.onUltimate) this.h.onUltimate()
				return
			}
			if (k === '1' && this.h.onUseItem) return this.h.onUseItem('heal_pill')
			if (k === '2' && this.h.onUseItem) return this.h.onUseItem('ward_charm')
			const i = 'abcd'.indexOf(k)
			if (i >= 0) this.h.onAnswer(i)
		})
		this.showLobby()
	}

	fit() {
		const s = Math.min(window.innerWidth / 1280, window.innerHeight / 720)
		this.root.style.transform = `scale(${s})`
		this.root.style.left = `${(window.innerWidth - 1280 * s) / 2}px`
		this.root.style.top = `${(window.innerHeight - 720 * s) / 2}px`
	}

	// ---------- HUD ----------
	buildHUD() {
		const hud = h('div')
		hud.id = 'hud'
		const mk = (cls, name) => {
			const w = h('div', `hpwrap ${cls}`)
			const nameEl = h('div', 'hpname', name)
			const frame = h('div', 'hpframe')
			const crest = h('div', 'hpcrest')
			crest.innerHTML = `<svg viewBox="0 0 46 16" width="46" height="16"><path d="M2 14 C6 4, 16 2, 23 8 C28 12, 34 6, 44 13 L42 15 L2 15 Z" fill="#e6be5c" stroke="#2b1806" stroke-width="1.5"/><circle cx="14" cy="8" r="2.2" fill="#a32525" stroke="#fff0b3" stroke-width=".9"/></svg>`
			const bar = h('div', 'hpbar')
			const dmg = h('div', 'hpdmg')
			const fill = h('div', 'hpfill')
			const txt = h('div', 'hptext', '100 / 100')
			bar.append(dmg, fill, txt)
			frame.append(crest, bar)
			w.append(nameEl, frame)
			hud.append(w)
			return { nameEl, frame, dmg, fill, txt, pct: 100 }
		}
		this.hpHero = mk('l', '⚔ Kiếm Khách')
		this.hpEnemy = mk('r', 'Lâu La Ma Giáo ☠')

		const sc = h('div', 'panel')
		sc.id = 'score'
		this.stageBadge = h('div', null, 'Ải 1/3')
		this.stageBadge.id = 'stagebadge'
		const line = h('div')
		line.id = 'scoreline'
		this.scoreEl = h('b', null, '0')
		line.append(document.createTextNode('ĐIỂM'), this.scoreEl)
		this.comboEl = h('div')
		this.comboEl.id = 'combo'
		sc.append(this.stageBadge, line, this.comboEl)
		hud.append(sc)

		this.toast = h('div', 'panel hidden')
		this.toast.id = 'toast'
		hud.append(this.toast)

		this.banner = h('div', 'panel hidden')
		this.banner.id = 'banner'
		hud.append(this.banner)

		this.matchupEl = h('div', null, '⚔ Kiếm Khách đấu Lâu La Ma Giáo')
		this.matchupEl.id = 'matchup'
		hud.append(this.matchupEl)

		// Thanh Nộ + nút Tuyệt kỹ + badge trạng thái
		const rageWrap = h('div')
		rageWrap.id = 'ragewrap'
		const rageBar = h('div')
		rageBar.id = 'ragebar'
		this.rageFill = h('div')
		this.rageFill.id = 'ragefill'
		this.rageText = h('div', null, '🔥 Nộ 0%')
		this.rageText.id = 'ragetext'
		rageBar.append(this.rageFill, this.rageText)
		this.ultBtn = h('button', null, '⚡ Tuyệt kỹ (Space)')
		this.ultBtn.id = 'ultbtn'
		this.ultBtn.disabled = true
		this.ultBtn.addEventListener('click', () => this.h.onUltimate && this.h.onUltimate())
		rageWrap.append(rageBar, this.ultBtn)
		hud.append(rageWrap)

		this.statusesEl = h('div')
		this.statusesEl.id = 'statuses'
		hud.append(this.statusesEl)

		const hudBack = h('button', 'back-sm', '⛩ Về Sơn Môn')
		hudBack.id = 'hudback'
		hudBack.addEventListener('click', () => this.h.onLobby())
		hud.append(hudBack)

		this.hud = hud
		this.hud.classList.add('hidden')
		this.root.append(hud)
	}

	setFighterNames(heroName, enemyName) {
		this.hpHero.nameEl.textContent = `⚔ ${heroName}`
		this.hpEnemy.nameEl.textContent = `${enemyName} ☠`
	}

	setStage(stage, total = 3) {
		this.stageBadge.textContent = `Ải ${stage}/${total}`
	}

	setStageLabel(label) {
		this.stageBadge.textContent = label
	}

	setMatchup(heroName, enemyName) {
		this.matchupEl.textContent = `⚔ ${heroName} đấu ${enemyName}`
	}

	setRage(val) {
		const v = Math.max(0, Math.min(100, Math.round(val)))
		this.rageFill.style.width = `${v}%`
		this.rageText.textContent = v >= 100 ? '🔥 NỘ ĐẦY 100%!' : `🔥 Nộ ${v}%`
		const ready = v >= 100
		this.ultBtn.disabled = !ready
		this.ultBtn.classList.toggle('ready', ready)
	}

	setHeroStatuses({ poisoned = false, ward = false } = {}) {
		this.statusesEl.replaceChildren()
		if (poisoned) this.statusesEl.append(h('span', 'stbadge poison', '☠ Trúng độc (-4~5 HP/lượt)'))
		if (ward) this.statusesEl.append(h('span', 'stbadge ward', '🧿 Bùa Miễn Ngã đang bật'))
	}

	setHP(side, hp, max = 100) {
		const o = side === 'hero' ? this.hpHero : this.hpEnemy
		const pct = Math.max(0, Math.min(1, hp / max)) * 100
		const isDamage = pct < o.pct - 0.1
		o.fill.style.width = `${pct}%`
		if (isDamage) {
			o.dmg.classList.remove('instant')
			void o.dmg.offsetWidth
			o.dmg.style.width = `${pct}%`
			o.frame.classList.remove('hit-shake')
			void o.frame.offsetWidth
			o.frame.classList.add('hit-shake')
		} else {
			// Hồi máu hoặc reset ải mới: thanh tàn máu khớp ngay không trễ
			o.dmg.classList.add('instant')
			o.dmg.style.width = `${pct}%`
		}
		o.pct = pct
		o.txt.textContent = `${Math.max(0, Math.round(hp))} / ${max}`
	}

	setScore(score, combo) {
		this.scoreEl.textContent = score
		this.comboEl.textContent = combo > 1 ? `🔥 Combo x${combo}` : ' '
	}

	showToast(w) {
		this.toast.replaceChildren()
		this.toast.append(h('div', 'w', w.en))
		if (w.ipa || w.pos) this.toast.append(h('div', 'p', [w.ipa, w.pos].filter(Boolean).join('  ·  ')))
		this.toast.append(h('div', 'm', w.vi))
		this.toast.classList.remove('hidden')
		clearTimeout(this.toastTimer)
		this.toastTimer = setTimeout(() => this.hideToast(), 1700)
	}
	hideToast() {
		clearTimeout(this.toastTimer)
		this.toast.classList.add('hidden')
	}

	showBanner(text) {
		this.banner.textContent = text
		this.banner.classList.remove('hidden')
	}
	hideBanner() {
		this.banner.classList.add('hidden')
	}

	// ---------- câu hỏi ----------
	buildQuiz() {
		const q = h('div', 'panel hidden')
		q.id = 'quiz'
		const bar = h('div')
		bar.id = 'timerbar'
		this.timerFill = h('div')
		this.timerFill.id = 'timerfill'
		bar.append(this.timerFill)
		const row = h('div')
		row.id = 'qrow'
		this.qtext = h('div')
		this.qtext.id = 'qtext'
		this.qcue = h('div')
		this.qcue.id = 'qcue'
		this.timerNum = h('div')
		this.timerNum.id = 'timernum'
		row.append(this.qtext, this.qcue, this.timerNum)
		const opts = h('div')
		opts.id = 'opts'
		this.optBtns = []
		for (let i = 0; i < 4; i++) {
			const b = h('button', 'opt')
			b.append(h('i', null, 'ABCD'[i]), h('span'))
			b.addEventListener('click', () => this.h.onAnswer(i))
			opts.append(b)
			this.optBtns.push(b)
		}
		q.append(bar, row, opts)

		// Thanh vật phẩm chiến đấu ở góc dưới trái (phím 1, 2)
		const itemBar = h('div')
		itemBar.id = 'itembar'
		this.healBtn = h('button', 'itembtn')
		this.healBtn.addEventListener('click', () => this.h.onUseItem && this.h.onUseItem('heal_pill'))
		this.wardBtn = h('button', 'itembtn')
		this.wardBtn.addEventListener('click', () => this.h.onUseItem && this.h.onUseItem('ward_charm'))
		itemBar.append(this.healBtn, this.wardBtn)
		q.append(itemBar)

		this.quiz = q
		this.root.append(q)
		this.refreshBattleItems(false)
	}

	refreshBattleItems(wardActive = false) {
		if (!this.healBtn || !this.wardBtn) return
		const hCount = progress.itemCount('heal_pill')
		const wCount = progress.itemCount('ward_charm')
		this.healBtn.textContent = `[1] 💊 Hồi Máu (x${hCount})`
		this.healBtn.disabled = hCount <= 0
		this.wardBtn.textContent = wardActive ? '[2] 🧿 Đang bật!' : `[2] 🧿 Miễn Ngã (x${wCount})`
		this.wardBtn.disabled = !wardActive && wCount <= 0
		this.wardBtn.classList.toggle('armed', Boolean(wardActive))
	}

	setCombatCue(text, cls = '') {
		this.qcue.textContent = text || ''
		this.qcue.className = cls
	}

	setQuestion(text, hint, options) {
		this.qtext.replaceChildren(document.createTextNode(text))
		if (hint) {
			const s = h('small', null, `  ${hint}`)
			this.qtext.append(s)
		}
		this.optBtns.forEach((b, i) => {
			const has = i < options.length
			b.style.visibility = has ? 'visible' : 'hidden'
			b.className = 'opt'
			b.disabled = false
			if (has) b.lastChild.textContent = options[i]
		})
	}

	markAnswers(correct, chosen) {
		this.optBtns.forEach((b, i) => {
			b.disabled = true
			if (i === correct) b.classList.add('ok')
			else if (i === chosen) b.classList.add('bad')
		})
	}

	setTimer(t, max) {
		const f = Math.max(0, t / max)
		this.timerFill.style.width = `${f * 100}%`
		this.timerFill.style.background = f > 0.5 ? '#5be37d' : f > 0.25 ? '#ffd34a' : '#ff6a6a'
		this.timerNum.textContent = `⏱ ${Math.ceil(Math.max(0, t))}s`
	}

	buildAudioBar() {
		const bar = h('div')
		bar.id = 'audiobar'
		const bgmBtn = h('button', 'audiobtn')
		const sfxBtn = h('button', 'audiobtn')
		const sync = () => {
			const bgmOn = audio.isBgmEnabled()
			const sfxOn = audio.isSfxEnabled()
			bgmBtn.textContent = bgmOn ? '🎵 Nhạc: Bật' : '🔇 Nhạc: Tắt'
			bgmBtn.classList.toggle('off', !bgmOn)
			sfxBtn.textContent = sfxOn ? '🔊 SFX: Bật' : '🔇 SFX: Tắt'
			sfxBtn.classList.toggle('off', !sfxOn)
		}
		bgmBtn.addEventListener('click', () => {
			audio.unlock()
			audio.toggleBgm()
			sync()
		})
		sfxBtn.addEventListener('click', () => {
			audio.unlock()
			audio.toggleSfx()
			sync()
		})
		sync()
		bar.append(bgmBtn, sfxBtn)
		this.root.append(bar)
	}

	notifyScreen(screen) {
		if (screen !== 'battle') audio.playBgm('hub')
		if (this.h.onScreenChange) this.h.onScreenChange(screen)
	}

	// ---------- Sảnh chờ Sơn Môn (Bản đồ tương tác 1280x720) ----------
	buildLobby() {
		const l = h('div', 'overlay')
		l.id = 'lobby'

		// Ảnh bản đồ phủ kín 1280x720
		const map = h('img')
		map.id = 'lobbymap'
		map.src = 'images/lobby_map.webp'
		map.alt = 'Bản đồ Sơn Môn'
		l.append(map)

		// Lớp hiệu ứng mây trôi & lá rơi trên bản đồ
		const fx = h('div')
		fx.id = 'lobbyfx'
		const clouds = [
			{ top: 28, w: 340, h: 68, dur: 42, delay: -8 },
			{ top: 108, w: 410, h: 78, dur: 54, delay: -28 },
			{ top: 215, w: 290, h: 56, dur: 38, delay: -14 },
			{ top: 485, w: 460, h: 90, dur: 48, delay: -22 },
			{ top: 590, w: 520, h: 98, dur: 60, delay: -40 },
		]
		for (const cl of clouds) {
			const c = h('div', 'lcloud')
			c.style.cssText = `top:${cl.top}px;width:${cl.w}px;height:${cl.h}px;animation-duration:${cl.dur}s;animation-delay:${cl.delay}s`
			fx.append(c)
		}
		const leafPalette = ['#4f8545', '#6ea65b', '#3c6b36', '#c9a64c', '#a8843c']
		for (let i = 0; i < 16; i++) {
			const lf = h('div', 'lleaf')
			const left = 80 + ((i * 89) % 1260)
			const dur = 8 + (i % 5) * 1.9
			const delay = -(i * 1.15)
			const sc = 0.75 + (i % 4) * 0.18
			lf.style.cssText = `left:${left}px;background:${leafPalette[i % leafPalette.length]};width:${Math.round(18 * sc)}px;height:${Math.round(7 * sc)}px;animation-duration:${dur}s;animation-delay:${delay}s`
			fx.append(lf)
		}
		l.append(fx)

		// Tiêu đề cổ trang gọn trên cùng (không che Đấu trường)
		const title = h('div', null, 'Kiếm Khách Từ Vựng · Sơn Môn')
		title.id = 'lobbytitle'
		l.append(title)

		// Góc trên trái: ảnh tướng đang chọn + chỉ số (bấm vào mở màn chọn tướng)
		const heroBtn = h('button')
		heroBtn.id = 'lobbyhero'
		heroBtn.title = 'Bấm để đổi tướng'
		const hFrame = h('div', 'lh-frame')
		this.lobbyHeroImg = h('img')
		this.lobbyHeroImg.alt = 'Tướng đã chọn'
		hFrame.append(this.lobbyHeroImg)
		const hInfo = h('div', 'lh-info')
		this.lobbyHeroName = h('div', 'lh-name')
		this.lobbyHeroStat = h('div', 'lh-stat')
		hInfo.append(h('div', 'lh-tag', 'Tướng xuất trận'), this.lobbyHeroName, this.lobbyHeroStat)
		heroBtn.append(hFrame, hInfo)
		heroBtn.addEventListener('click', () => {
			audio.unlock()
			this.showMenu()
		})
		l.append(heroBtn)

		// Góc trên phải: số từ đã thuộc & số từ cần phục thù
		this.lobbyStat = h('div')
		this.lobbyStat.id = 'lobbystat'
		l.append(this.lobbyStat)

		// 4 công trình tương ứng 4 nút bấm đặt khớp theo ảnh lobby_map.webp (1280x720)
		const spots = [
			{
				id: 'arena',
				label: '⚔ Vượt Ải',
				tip: 'Đấu trường — Chọn tướng, vượt 3 ải Boss Ma Giáo',
				cls: 'primary',
				box: 'left:445px;top:52px;width:390px;height:258px;padding-bottom:8px',
				glow: 'rgba(255,204,88,.62)',
				delay: '0s',
				onClick: () => this.showMenu(),
			},
			{
				id: 'pavilion',
				label: '📜 Luyện Công',
				tip: 'Đình trúc — Lật thẻ từ vựng, không tính giờ',
				cls: '',
				box: 'left:105px;top:205px;width:320px;height:258px;padding-bottom:10px',
				glow: 'rgba(110,238,150,.55)',
				delay: '-0.8s',
				onClick: () => this.showPractice(),
			},
			{
				id: 'altar',
				label: '🔥 Phục Thù',
				tip: 'Tế đàn lửa — Đấu lại các từ từng trả lời sai',
				cls: '',
				box: 'left:840px;top:155px;width:360px;height:315px;padding-bottom:14px',
				glow: 'rgba(255,96,52,.66)',
				delay: '-1.6s',
				onClick: () => {
					this.h.onRevenge()
				},
			},
			{
				id: 'pagoda',
				label: '📚 Tàng Kinh Các',
				tip: 'Tháp cổ — Tra cứu, lọc & thêm từ mới',
				cls: '',
				box: 'left:535px;top:340px;width:270px;height:275px;padding-bottom:6px',
				glow: 'rgba(255,216,118,.58)',
				delay: '-2.3s',
				onClick: () => {
					this.h.onLibrary()
				},
			},
		]

		this.spotRefs = {}
		for (const sp of spots) {
			const b = h('button', `spot ${sp.cls}`)
			b.dataset.spot = sp.id
			b.style.cssText = `${sp.box};--glow:${sp.glow}`
			const glow = h('div', 'spot-glow')
			const bob = h('div', 'sign-bob')
			bob.style.animationDelay = sp.delay
			const sign = h('div', 'sign', sp.label)
			let badge = null
			if (sp.id === 'altar') {
				badge = h('span', 'spot-count hidden', '0')
				sign.append(badge)
			}
			const tip = h('div', 'spot-tip', sp.tip)
			bob.append(sign, tip)
			b.append(glow, bob)
			b.addEventListener('click', () => {
				audio.unlock()
				sp.onClick()
			})
			l.append(b)
			this.spotRefs[sp.id] = { b, sign, tip, badge }
		}

		this.lobbyMsg = h('div')
		this.lobbyMsg.id = 'lobbymsg'
		l.append(this.lobbyMsg)

		this.lobby = l
		this.root.append(l)
	}

	showLobbyNotice(msg) {
		this.lobbyMsg.textContent = msg
		clearTimeout(this.lobbyMsgTimer)
		this.lobbyMsgTimer = setTimeout(() => {
			if (this.lobbyMsg) this.lobbyMsg.textContent = ''
		}, 3500)
	}

	refreshLobby() {
		const s = storage.getSummary()
		const hero = HEROES.find((x) => x.id === this.heroId) || HEROES[0]
		this.lobbyHeroImg.src = this.heroPreviews[hero.id] || hero.image
		this.lobbyHeroImg.alt = hero.name
		this.lobbyHeroName.textContent = hero.name
		this.lobbyHeroStat.textContent = `HP ${hero.hp} · ATK ${hero.attack}`

		const mkStat = (label, val, cls = '') => {
			const d = h('div', `ls-item ${cls}`)
			d.append(h('span', null, label), h('b', null, String(val)))
			return d
		}
		this.lobbyStat.replaceChildren(
			mkStat('Đã thuộc', s.masteredCount),
			h('div', 'ls-sep'),
			mkStat('Cần phục thù', s.wrongCount, 'revenge')
		)
		const altar = this.spotRefs.altar
		if (altar && altar.badge) {
			altar.badge.textContent = String(s.wrongCount)
			altar.badge.classList.toggle('hidden', s.wrongCount === 0)
			altar.tip.textContent =
				s.wrongCount > 0
					? `Tế đàn lửa — Ôn lại ${s.wrongCount} từ từng trả lời sai`
					: 'Tế đàn lửa — Đấu lại các từ từng trả lời sai'
		}
		this.lobbyMsg.textContent = ''
	}

	showLobby() {
		this.refreshLobby()
		this.lobby.classList.remove('hidden')
		this.menu.classList.add('hidden')
		this.practice.classList.add('hidden')
		this.hud.classList.add('hidden')
		this.quiz.classList.add('hidden')
		this.result.classList.add('hidden')
		this.hideToast()
		this.hideBanner()
		this.notifyScreen('lobby')
	}

	// ---------- Luyện Công (Flashcard lật 3D, không tính giờ) ----------
	buildPractice() {
		const p = h('div', 'overlay hidden')
		p.id = 'practice'
		const card = h('div', 'card panel')

		const head = h('div', 'headrow')
		head.append(h('h1', null, '📜 Luyện Công'))
		const back = h('button', 'back-sm', '⛩ Về Sơn Môn')
		back.addEventListener('click', () => this.showLobby())
		head.append(back)
		card.append(head)

		// Bộ lọc cấp độ luyện công
		const decks = h('div')
		decks.id = 'pdecks'
		this.pDeckBtns = {}
		const deckDefs = [
			['all', 'Tất cả'],
			...LEVELS.map((l) => [l.id, l.label.split(' ')[0]]),
			['custom', 'Tự nhập'],
		]
		for (const [id, label] of deckDefs) {
			const b = h('button', 'pdeck', label)
			b.addEventListener('click', () => this.setPracticeDeck(id))
			decks.append(b)
			this.pDeckBtns[id] = b
		}
		card.append(decks)

		// Bộ lọc chủ đề luyện công
		const pTopics = h('div', 'topics')
		this.pTopicBtns = {}
		this.pTopic = 'Tất cả'
		for (const tp of TOPICS) {
			const b = h('button', 'tbtn', tp)
			b.addEventListener('click', () => this.setPracticeTopic(tp))
			pTopics.append(b)
			this.pTopicBtns[tp] = b
		}
		card.append(pTopics)

		this.pMeta = h('div')
		this.pMeta.id = 'pmeta'
		card.append(this.pMeta)

		// Thẻ lật 3D
		const wrap = h('div', 'fc-wrap')
		const fc = h('div', 'fc-card')
		fc.addEventListener('click', () => this.flipCard())

		const front = h('div', 'fc-face fc-front')
		this.fcBadge = h('div', 'fc-badge')
		this.fcEn = h('div', 'fc-en')
		this.fcIpa = h('div', 'fc-ipa')
		const spFront = h('button', 'fc-speak', '🔊 Nghe phát âm')
		spFront.addEventListener('click', (e) => {
			e.stopPropagation()
			const w = this.currentPracticeWord()
			if (w) speak(w.en)
		})
		front.append(this.fcBadge, this.fcEn, this.fcIpa, spFront, h('div', 'fc-hint', 'Bấm vào thẻ hoặc Space để lật xem nghĩa'))

		const backFace = h('div', 'fc-face fc-back')
		this.fcBadgeBack = h('div', 'fc-badge')
		this.fcVi = h('div', 'fc-vi')
		this.fcBackSub = h('div', 'fc-sub')
		this.fcStat = h('div', 'fc-stat')
		const spBack = h('button', 'fc-speak', '🔊 Nghe lại')
		spBack.addEventListener('click', (e) => {
			e.stopPropagation()
			const w = this.currentPracticeWord()
			if (w) speak(w.en)
		})
		backFace.append(this.fcBadgeBack, this.fcVi, this.fcBackSub, this.fcStat, spBack)

		fc.append(front, backFace)
		wrap.append(fc)
		card.append(wrap)
		this.fcCard = fc

		// Nút chuyển thẻ
		const nav = h('div', 'pnav')
		const prev = h('button', 'btn alt', '◀ Trước')
		prev.addEventListener('click', () => this.stepPractice(-1))
		const flip = h('button', 'btn alt', '🔄 Lật thẻ')
		flip.addEventListener('click', () => this.flipCard())
		const next = h('button', 'btn alt', 'Sau ▶')
		next.addEventListener('click', () => this.stepPractice(1))
		nav.append(prev, flip, next)
		card.append(nav)

		// Nút Đã thuộc / Chưa thuộc
		const mark = h('div', 'pmark')
		const yes = h('button', 'btn okbtn', '✓ Đã thuộc')
		yes.addEventListener('click', () => this.markPractice(true))
		const no = h('button', 'btn badbtn', '✗ Chưa thuộc')
		no.addEventListener('click', () => this.markPractice(false))
		mark.append(yes, no)
		card.append(mark)

		p.append(card)
		this.practice = p
		this.root.append(p)
		this.pDeck = 'all'
		this.pWords = []
		this.pIdx = 0
	}

	showPractice() {
		this.lobby.classList.add('hidden')
		this.menu.classList.add('hidden')
		this.hud.classList.add('hidden')
		this.quiz.classList.add('hidden')
		this.result.classList.add('hidden')
		this.practice.classList.remove('hidden')
		const hasCustom = loadCustom().length > 0
		this.pDeckBtns.custom.classList.toggle('hidden', !hasCustom)
		if (!hasCustom && this.pDeck === 'custom') this.pDeck = 'all'
		this.setPracticeDeck(this.pDeck)
		this.notifyScreen('practice')
	}

	setPracticeDeck(id) {
		this.pDeck = id
		this.applyPracticeFilter()
	}

	setPracticeTopic(tp) {
		this.pTopic = tp
		this.applyPracticeFilter()
	}

	applyPracticeFilter() {
		const id = this.pDeck
		for (const k in this.pDeckBtns) this.pDeckBtns[k].classList.toggle('sel', k === id)
		for (const k in this.pTopicBtns) this.pTopicBtns[k].classList.toggle('sel', k === this.pTopic)
		let base = []
		if (id === 'all') {
			base = [...VOCAB.easy, ...VOCAB.medium, ...VOCAB.hard, ...loadCustom()]
		} else if (id === 'custom') {
			base = loadCustom()
		} else {
			base = [...(VOCAB[id] || [])]
		}
		this.pWords = this.pTopic === 'Tất cả' ? base : base.filter((w) => (w.topic || 'Giao tiếp') === this.pTopic)
		this.pIdx = 0
		this.renderPracticeCard()
	}

	currentPracticeWord() {
		return this.pWords[this.pIdx] || null
	}

	renderPracticeCard() {
		this.fcCard.classList.remove('flipped')
		const w = this.currentPracticeWord()
		const total = this.pWords.length
		const masteredInDeck = this.pWords.filter((x) => storage.isMastered(x.en)).length
		this.pMeta.replaceChildren(
			h('span', null, `Thẻ ${total ? this.pIdx + 1 : 0} / ${total}`),
			h('span', null, `Đã thuộc bộ này: ${masteredInDeck}/${total}`)
		)
		if (!w) {
			this.fcEn.textContent = 'Chưa có từ vựng'
			this.fcIpa.textContent = ''
			this.fcVi.textContent = ''
			this.fcBackSub.textContent = ''
			this.fcStat.textContent = ''
			return
		}
		const mastered = storage.isMastered(w.en)
		const st = storage.getWordStats(w.en)
		const badgeText = mastered ? '✓ Đã thuộc' : 'Chưa thuộc'
		for (const b of [this.fcBadge, this.fcBadgeBack]) {
			b.textContent = badgeText
			b.className = mastered ? 'fc-badge ok' : 'fc-badge'
		}
		this.fcEn.textContent = w.en
		this.fcIpa.textContent = [w.ipa, w.pos].filter(Boolean).join('  ·  ') || '—'
		this.fcVi.textContent = w.vi
		this.fcBackSub.textContent = [w.en, w.ipa].filter(Boolean).join('  ·  ')
		this.fcStat.textContent = `Thống kê đấu: Đúng ${st.right} · Sai ${st.wrong}`
	}

	flipCard() {
		if (!this.currentPracticeWord()) return
		this.fcCard.classList.toggle('flipped')
	}

	stepPractice(delta) {
		if (!this.pWords.length) return
		this.pIdx = (this.pIdx + delta + this.pWords.length) % this.pWords.length
		this.renderPracticeCard()
	}

	markPractice(isMastered) {
		const w = this.currentPracticeWord()
		if (!w) return
		storage.setMastered(w, isMastered)
		if (isMastered) audio.correct()
		else audio.whoosh()
		this.stepPractice(1)
	}

	// ---------- menu Vượt Ải ----------
	buildMenu() {
		const m = h('div', 'overlay hidden')
		m.id = 'menu'
		const card = h('div', 'card panel')
		const head = h('div', 'headrow')
		head.append(h('h1', null, '⚔ Vượt Ải'))
		const back = h('button', 'back-sm', '⛩ Về Sơn Môn')
		back.addEventListener('click', () => this.showLobby())
		head.append(back)
		card.append(head, h('div', 'sub', 'Chọn tướng và cấp độ từ vựng để vượt 3 ải Ma Giáo!'))

		// Hàng chọn nhân vật HEROES
		card.append(h('div', 'sec', '1. Chọn Tướng'))
		const hGrid = h('div')
		hGrid.id = 'heroes'
		this.heroBtns = {}
		for (const hero of HEROES) {
			const b = h('button', 'hcard')
			const img = h('img', 'himg')
			img.alt = hero.name
			img.src = this.heroPreviews[hero.id] || hero.image
			const sk = h('div', 'hskill', hero.skillName)
			sk.style.color = hero.vfxColor
			b.append(
				img,
				h('div', 'hname', hero.name),
				h('div', 'hdesc', hero.desc),
				h('div', 'hstat', `HP ${hero.hp} · ATK ${hero.attack}`),
				sk
			)
			b.addEventListener('click', () => this.selectHero(hero.id))
			hGrid.append(b)
			this.heroBtns[hero.id] = b
		}
		card.append(hGrid)

		// Phần chọn cấp độ từ vựng
		card.append(h('div', 'sec', '2. Cấp độ từ vựng'))
		const lGrid = h('div')
		lGrid.id = 'lvls'
		this.lvlBtns = {}
		const mkLvl = (id, label, full = false) => {
			const b = h('button', full ? 'lvl full' : 'lvl', label)
			b.addEventListener('click', () => this.selectLevel(id))
			lGrid.append(b)
			this.lvlBtns[id] = b
		}
		LEVELS.forEach((l) => mkLvl(l.id, l.label))
		mkLvl('custom', '', true)
		card.append(lGrid)

		// Phần chọn chủ đề
		card.append(h('div', 'sec', '3. Chủ đề từ vựng'))
		const tBar = h('div', 'topics')
		this.topicBtns = {}
		this.topic = 'Tất cả'
		for (const tp of TOPICS) {
			const b = h('button', 'tbtn', tp)
			b.addEventListener('click', () => this.selectTopic(tp))
			tBar.append(b)
			this.topicBtns[tp] = b
		}
		card.append(tBar)

		// Nút bắt đầu vượt ải + tự nhập từ vựng
		const row = h('div', 'row')
		row.style.marginTop = '10px'
		const start = h('button', 'btn primary', '⚔ Bắt đầu vượt ải')
		start.style.flex = '2'
		start.addEventListener('click', () => this.h.onStart(this.level, this.heroId, this.topic))
		const cust = h('button', 'btn alt', '✎ Tự nhập từ vựng')
		cust.style.flex = '1'
		cust.addEventListener('click', () => this.showCustom())
		row.append(start, cust)
		card.append(row)

		m.append(card)
		this.menu = m
		this.root.append(m)
		this.selectHero(HEROES[0].id, false)
		this.selectLevel('easy')
		this.selectTopic('Tất cả')
		this.setCustomCount(this.customCount)
	}

	selectTopic(tp) {
		this.topic = tp
		for (const k in this.topicBtns) this.topicBtns[k].classList.toggle('sel', k === tp)
	}

	selectHero(id, notify = true) {
		this.heroId = id
		for (const k in this.heroBtns) this.heroBtns[k].classList.toggle('sel', k === id)
		if (notify && this.h.onSelectHero) this.h.onSelectHero(id)
	}

	selectLevel(id) {
		this.level = id
		for (const k in this.lvlBtns) this.lvlBtns[k].classList.toggle('sel', k === id)
	}

	setCustomCount(n) {
		this.customCount = n
		const b = this.lvlBtns.custom
		b.textContent = `Từ vựng của bạn (${n} từ)`
		b.classList.toggle('hidden', n === 0)
		if (n === 0 && this.level === 'custom') this.selectLevel('easy')
	}

	showMenu() {
		this.lobby.classList.add('hidden')
		this.practice.classList.add('hidden')
		this.menu.classList.remove('hidden')
		this.hud.classList.add('hidden')
		this.quiz.classList.add('hidden')
		this.result.classList.add('hidden')
		this.hideBanner()
		this.notifyScreen('menu')
	}

	showBattle() {
		this.lobby.classList.add('hidden')
		this.practice.classList.add('hidden')
		this.menu.classList.add('hidden')
		this.result.classList.add('hidden')
		this.hud.classList.remove('hidden')
		this.quiz.classList.remove('hidden')
		this.hideToast()
		this.hideBanner()
		this.notifyScreen('battle')
	}

	// ---------- modal tự nhập ----------
	buildCustom() {
		const c = h('div', 'overlay hidden')
		c.id = 'custom'
		const card = h('div', 'card panel')
		card.append(h('h1', null, 'Tự nhập từ vựng'))
		card.append(h('div', 'sub', 'Mỗi dòng một từ theo định dạng:  English - Tiếng Việt   (tối thiểu 4 từ)'))
		this.ta = h('textarea')
		this.ta.placeholder = 'apple - quả táo\nbeautiful - xinh đẹp\ndangerous - nguy hiểm\nknowledge - kiến thức'
		this.cerr = h('div')
		this.cerr.id = 'cerr'
		const row = h('div', 'row')
		const play = h('button', 'btn primary', 'Lưu & chơi ngay')
		play.style.marginTop = '4px'
		play.addEventListener('click', () => {
			const r = this.h.onCustomPlay(this.ta.value)
			if (!r.ok) this.cerr.textContent = r.msg
			else this.c.classList.add('hidden')
		})
		const close = h('button', 'btn alt', 'Đóng')
		close.addEventListener('click', () => this.c.classList.add('hidden'))
		row.append(play, close)
		card.append(this.ta, this.cerr, row)
		c.append(card)
		this.c = c
		this.root.append(c)
	}

	showCustom(prefill) {
		if (prefill != null) this.ta.value = prefill
		this.cerr.textContent = ''
		this.c.classList.remove('hidden')
	}

	// ---------- kết quả ----------
	buildResult() {
		const r = h('div', 'overlay hidden')
		r.id = 'result'
		const card = h('div', 'card panel')
		this.rTitle = h('h1')
		this.rStats = h('div')
		this.rStats.id = 'stats'
		this.rWrongTitle = h('div', 'sub')
		this.rWrong = h('div')
		this.rWrong.id = 'wrong'
		const row = h('div', 'row')
		const again = h('button', 'btn primary', '↻ Chơi lại')
		again.style.marginTop = '4px'
		again.addEventListener('click', () => this.h.onReplay())
		const menu = h('button', 'btn alt', 'Chọn tướng')
		menu.addEventListener('click', () => this.h.onMenu())
		const lobby = h('button', 'btn alt', '⛩ Về Sơn Môn')
		lobby.addEventListener('click', () => this.h.onLobby())
		row.append(again, menu, lobby)
		card.append(this.rTitle, this.rStats, this.rWrongTitle, this.rWrong, row)
		r.append(card)
		this.result = r
		this.root.append(r)
	}

	showResult({ note = '', win, stage, totalStages, score, maxCombo, correct, total, wrong }) {
		this.rTitle.textContent = win ? '🏆 VƯỢT ẢI THÀNH CÔNG!' : `💀 THẤT BẠI (Ải ${stage}/${totalStages})`
		this.rTitle.className = win ? '' : 'lose'
		const stat = (label, v) => {
			const d = h('div')
			d.append(h('div', null, label), h('b', null, String(v)))
			return d
		}
		this.rStats.replaceChildren(
			stat('Điểm', score),
			stat('Combo tối đa', maxCombo),
			stat('Đúng', `${correct}/${total}`),
			stat('Ải', win ? `${totalStages}/${totalStages}` : `${stage}/${totalStages}`)
		)
		this.rWrong.replaceChildren()
		if (wrong.length === 0) {
			this.rWrongTitle.textContent = 'Tuyệt vời — bạn không sai từ nào!'
			this.rWrong.classList.add('hidden')
		} else {
			this.rWrongTitle.textContent = `Từ vựng cần ôn lại (${wrong.length})`
			this.rWrong.classList.remove('hidden')
			for (const w of wrong) {
				const it = h('div', 'it')
				const sp = h('button', null, '🔊')
				sp.addEventListener('click', () => speak(w.en))
				it.append(h('b', null, w.en), h('em', null, w.ipa || ''), h('span', null, w.vi), sp)
				this.rWrong.append(it)
			}
		}
		if (note) this.rWrongTitle.textContent = note + this.rWrongTitle.textContent
		this.hud.classList.add('hidden')
		this.quiz.classList.add('hidden')
		this.hideToast()
		this.hideBanner()
		this.result.classList.remove('hidden')
	}
}
