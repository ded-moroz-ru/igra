// ===== ДВИЖОК =====  (сценарий лежит в story.js)
const $ = s => document.querySelector(s);
const POS = {l:24, c:50, r:76};
let S, cur, typing = false, tm, full = "", logArr = [];

const fresh = name => ({id:"start", name, bg:null, cast:"", aff:{yar:0,kira:0,ilya:0,lesha:0,andr:0}, f:{}});
const val = v => typeof v === "function" ? v(S) : v;
const fmt = t => val(t).replace(/\{n\}/g, S.name);
const apply = fx => { if (fx) for (const k in fx) S.aff[k] += fx[k]; };

function setBg(k, force){
  if (!k || (S.bg === k && !force)) return;
  const u = `url(assets/bg/${k}.jpg?v=2)`, first = force || !S.bg;
  S.bg = k;
  if (first){ $("#bg").style.backgroundImage = u; $("#bg2").style.opacity = 0; return; }
  $("#bg2").style.backgroundImage = u; $("#bg2").style.opacity = 1;
  setTimeout(() => { $("#bg").style.backgroundImage = u; $("#bg2").style.opacity = 0; }, 700);
}

function setCast(arr, force){
  const key = arr.join(",");
  if (key === S.cast && !force) return;
  S.cast = key;
  $("#stage").innerHTML = arr.map(c => {
    const [k, p] = c.split(":");
    return `<img class="sp" data-k="${k}" src="assets/chars/${k}.png?v=2" style="left:${POS[p]}%" alt="">`;
  }).join("");
}

function show(id, restore){
  clearInterval(tm);
  cur = N[id]; if (!cur) return console.error("Нет сцены:", id);
  S.id = id;
  if (restore){ setBg(S.bg, true); setCast(S.cast ? S.cast.split(",") : [], true); }
  else {
    if (cur.set) Object.assign(S.f, cur.set);
    apply(cur.fx);
    if (cur.bg) setBg(cur.bg);
    if (cur.cast) setCast(cur.cast);
  }
  const C = CHARS[cur.who];
  $("#who").textContent = cur.who ? (cur.who === "me" ? S.name : C[0]) : "";
  $("#who").style.setProperty("--k", C ? C[1] : "#fff");
  $("#dlg").classList.remove("hide", "x"); $("#dlg").classList.toggle("nar", !cur.who);
  $("#bar").classList.remove("hide");
  document.querySelectorAll(".sp").forEach(s => s.classList.toggle("dim", !!cur.who && cur.who !== "me" && s.dataset.k !== cur.who));
  $("#choices").innerHTML = "";
  full = fmt(cur.t);
  logArr.push([$("#who").textContent, full]);
  let i = 0; typing = true; $("#arrow").classList.add("hide");
  tm = setInterval(() => { $("#txt").textContent = full.slice(0, ++i); if (i >= full.length) finish(); }, 18);
}

function finish(){
  clearInterval(tm); typing = false; $("#txt").textContent = full;
  if (cur.ch){
    cur.ch.filter(c => !c.if || c.if(S)).forEach(c => {
      const b = document.createElement("button");
      b.className = "btn"; b.textContent = c.t;
      b.onclick = e => { e.stopPropagation(); apply(c.fx); if (c.set) Object.assign(S.f, c.set); show(val(c.go)); };
      $("#choices").appendChild(b);
    });
    $("#choices").firstChild.focus();
  } else if (cur.end){
    const b = document.createElement("button");
    b.className = "btn"; b.textContent = "В главное меню";
    b.onclick = () => menu(); $("#choices").appendChild(b); b.focus();
  } else $("#arrow").classList.remove("hide");
}

function next(){
  if (typing) return finish();
  if (cur.ch || cur.end) return;
  show(val(cur.next));
}

function menu(){
  $("#title").classList.remove("hide"); ["#dlg","#bar","#logp"].forEach(s => $(s).classList.add("hide"));
  $("#choices").innerHTML = ""; $("#stage").innerHTML = "";
  $("#bCont").classList.toggle("hide", !localStorage.getItem("vn1"));
}

function start(st, restore){
  S = st; logArr = []; $("#title").classList.add("hide");
  if (!restore){ S.bg = null; S.cast = ""; }
  show(S.id, restore);
}

$("#dlg").onclick = next;
document.addEventListener("keydown", e => {
  if (!$("#title").classList.contains("hide") || !$("#logp").classList.contains("hide")) return;
  if ((e.key === " " || e.key === "Enter") && document.activeElement.tagName !== "BUTTON"){ e.preventDefault(); next(); }
});
$("#bNew").onclick = () => start(fresh($("#name").value.trim() || "Новичок"));
$("#bCont").onclick = () => start(JSON.parse(localStorage.getItem("vn1")), true);
$("#bSave").onclick = () => { try { localStorage.setItem("vn1", JSON.stringify(S)); $("#bSave").textContent = "Сохранено ✓"; setTimeout(() => $("#bSave").textContent = "Сохранить", 1200); } catch(e){ alert("Сохранение недоступно в этом режиме браузера"); } };
$("#bLoad").onclick = () => { const d = localStorage.getItem("vn1"); if (d) start(JSON.parse(d), true); };
$("#bLog").onclick = () => {
  const p = $("#logp");
  if (!p.classList.contains("hide")) return p.classList.add("hide");
  p.innerHTML = logArr.slice(-40).map(([w, t]) => `<p>${w ? `<b>${w}:</b> ` : ""}${t}</p>`).join("");
  p.classList.remove("hide"); p.scrollTop = p.scrollHeight;
};
$("#logp").onclick = () => $("#logp").classList.add("hide");
$("#bar").onclick = e => e.stopPropagation();
S = fresh(""); menu(); setBg("corridor"); S.bg = null;

// Enter в поле имени = «Новая игра»
$("#name").addEventListener("keydown", e => { if (e.key === "Enter") $("#bNew").click(); });
// Если что-то пошло не так (например, не загрузился story.js), покажем причину на экране
window.addEventListener("error", e => { $("#title p").textContent = "Ошибка: " + e.message + " (" + (e.filename || "").split("/").pop() + ":" + e.lineno + ")"; });
if (typeof N === "undefined") $("#title p").textContent = "Не найден story.js — он должен лежать в одной папке с index.html";
