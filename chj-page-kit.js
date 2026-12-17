/* CHJ Page Kit — common browser helpers, compatibility release 1.0.0. */
  window.CHJPageKit = window.CHJPageKit || (function(){
    function $(id, root){ return (root || document).getElementById(id); }
    function escapeHtml(str){
      return (str || "").replace(/[&<>"']/g, function(m){
        return { "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[m];
      });
    }
    function norm(str){ return (str || "").toString().toLowerCase().trim(); }
    function splitLangText(raw){
      var parts = (raw || "").split("|").map(function(x){ return x.trim(); }).filter(Boolean);
      if(parts.length >= 2){ return { ko:parts[0], en:parts.slice(1).join(" | ") }; }
      var one = (raw || "").trim();
      return { ko:one, en:one };
    }
    function pickLang(obj, lang){
      if(!obj) return "";
      if(typeof obj === "string") return obj;
      return obj[lang] || obj.ko || obj.en || obj.base || "";
    }
    function formatDate(iso, locale){
      try{
        var d = new Date(iso);
        if(isNaN(d)) return "";
        return d.toLocaleDateString(locale || "ko-KR", { year:"numeric", month:"2-digit", day:"2-digit" });
      }catch(e){ return ""; }
    }
    function buildLangSwitch(host, langs, current, onChange){
      if(!host) return;
      host.innerHTML = langs.map(function(item){
        return '<button class="chj-chip' + (item.value === current ? ' is-active' : '') + '" data-lang="' + escapeHtml(item.value) + '" type="button">' + escapeHtml(item.label) + '</button>';
      }).join("");
      host.onclick = function(e){
        var btn = e.target.closest("[data-lang]");
        if(!btn) return;
        var next = btn.getAttribute("data-lang");
        Array.prototype.forEach.call(host.querySelectorAll("[data-lang]"), function(node){
          node.classList.toggle("is-active", node.getAttribute("data-lang") === next);
        });
        if(onChange) onChange(next);
      };
    }
    function bindModal(cfg){
      var root = cfg.root;
      if(!root) return { open:function(){}, close:function(){} };
      var close = function(){
        root.classList.remove("is-open");
        root.setAttribute("aria-hidden","true");
        document.body.style.overflow = "";
        if(cfg.onClose) cfg.onClose();
      };
      var open = function(){
        root.classList.add("is-open");
        root.setAttribute("aria-hidden","false");
        document.body.style.overflow = "hidden";
      };
      (cfg.closeButtons || []).forEach(function(node){
        node && node.addEventListener("click", close);
      });
      if(cfg.backdrop) cfg.backdrop.addEventListener("click", close);
      document.addEventListener("keydown", function(e){
        if(e.key === "Escape" && root.classList.contains("is-open")) close();
      });
      return { open:open, close:close };
    }
    function feedUrl(label, max, start){
      var q = [ "alt=json", "max-results=" + (max || 50) ];
      if(start) q.push("start-index=" + start);
      return location.origin + "/feeds/posts/default/-/" + encodeURIComponent(label) + "?" + q.join("&");
    }
    function getYouTubeRef(html){
      if(!html) return null;
      var seed = (html.match(/[?&]v=([A-Za-z0-9_-]{6,})/) || [])[1] || (html.match(/youtu\.be\/([A-Za-z0-9_-]{6,})/) || [])[1] || null;
      var list = html.match(/youtube\.com\/playlist\?list=([A-Za-z0-9_-]{10,})/) || html.match(/[?&]list=([A-Za-z0-9_-]{10,})/);
      if(list) return { kind:"playlist", id:list[1], seedVideo:seed };
      var video = html.match(/youtube\.com\/embed\/([A-Za-z0-9_-]{6,})/) || html.match(/youtu\.be\/([A-Za-z0-9_-]{6,})/) || html.match(/[?&]v=([A-Za-z0-9_-]{6,})/) || html.match(/youtube\.com\/shorts\/([A-Za-z0-9_-]{6,})/);
      if(video) return { kind:"video", id:video[1], seedVideo:video[1] };
      return null;
    }
    function toLargeBloggerImage(url){
      return (url || "").replace(/\/s\d+(-[a-z])?\//i, "/s1600/").replace(/=s\d+(-[a-z])?(\?.*)?$/i, "=s1600");
    }
    function decodeHtml(str){
      var ta = document.createElement("textarea");
      ta.innerHTML = str || "";
      return ta.value;
    }
    function stripHtml(html){
      return decodeHtml(html || "").replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();
    }
    return {
      $:$,
      escapeHtml:escapeHtml,
      norm:norm,
      splitLangText:splitLangText,
      pickLang:pickLang,
      formatDate:formatDate,
      buildLangSwitch:buildLangSwitch,
      bindModal:bindModal,
      feedUrl:feedUrl,
      getYouTubeRef:getYouTubeRef,
      toLargeBloggerImage:toLargeBloggerImage,
      decodeHtml:decodeHtml,
      stripHtml:stripHtml
    };
  })();
