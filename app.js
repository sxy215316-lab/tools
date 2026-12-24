(function () {
  'use strict';

  /* ---------- 提示 ---------- */
  var toastEl = document.getElementById('toast');
  var toastTimer = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 1600);
  }

  /* ---------- 选项卡 ---------- */
  var tabs = document.querySelectorAll('.tab');
  var panels = document.querySelectorAll('.panel');
  tabs.forEach(function (t) {
    t.addEventListener('click', function () {
      var name = t.getAttribute('data-tab');
      tabs.forEach(function (x) {
        var on = x === t;
        x.classList.toggle('active', on);
        x.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      panels.forEach(function (p) {
        p.classList.toggle('active', p.id === 'panel-' + name);
      });
    });
  });

  /* ---------- 图片压缩 ---------- */
  var imgFile = document.getElementById('imgFile');
  var dropZone = document.getElementById('dropZone');
  var imgQuality = document.getElementById('imgQuality');
  var imgQualityVal = document.getElementById('imgQualityVal');
  var imgMax = document.getElementById('imgMax');
  var imgRun = document.getElementById('imgRun');
  var imgResult = document.getElementById('imgResult');
  var imgPreview = document.getElementById('imgPreview');
  var imgSizes = document.getElementById('imgSizes');
  var imgDownload = document.getElementById('imgDownload');
  var currentImg = null;
  var currentSize = 0;
  var currentName = 'image';
  var srcUrl = null;
  var outUrl = null;

  function formatBytes(n) {
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1024 / 1024).toFixed(2) + ' MB';
  }

  function handleImageFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) { toast('请选择图片文件'); return; }
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      if (srcUrl) URL.revokeObjectURL(srcUrl);
      srcUrl = url;
      currentImg = img;
      currentSize = file.size;
      currentName = (file.name || 'image').replace(/\.[^.]+$/, '');
      imgRun.disabled = false;
      compress();
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      toast('图片读取失败');
    };
    img.src = url;
  }

  function compress() {
    if (!currentImg) return;
    var max = parseInt(imgMax.value, 10) || 0;
    var q = parseFloat(imgQuality.value) || 0.8;
    var w = currentImg.naturalWidth;
    var h = currentImg.naturalHeight;
    var scale = max ? Math.min(1, max / Math.max(w, h)) : 1;
    var cw = Math.max(1, Math.round(w * scale));
    var ch = Math.max(1, Math.round(h * scale));
    var canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(currentImg, 0, 0, cw, ch);
    canvas.toBlob(function (blob) {
      if (!blob) { toast('压缩失败，换一张试试'); return; }
      if (outUrl) URL.revokeObjectURL(outUrl);
      outUrl = URL.createObjectURL(blob);
      imgPreview.src = outUrl;
      imgDownload.href = outUrl;
      imgDownload.setAttribute('download', currentName + '-compressed.jpg');
      var saved = currentSize ? Math.max(0, Math.round((1 - blob.size / currentSize) * 100)) : 0;
      imgSizes.textContent = formatBytes(currentSize) + ' → ' + formatBytes(blob.size) +
        '（省 ' + saved + '%） · ' + cw + '×' + ch;
      imgResult.hidden = false;
    }, 'image/jpeg', q);
  }

  imgFile.addEventListener('change', function () { handleImageFile(this.files[0]); });
  imgRun.addEventListener('click', compress);
  imgQuality.addEventListener('input', function () {
    imgQualityVal.textContent = Math.round(imgQuality.value * 100) + '%';
    if (currentImg) compress();
  });
  imgMax.addEventListener('change', function () { if (currentImg) compress(); });

  ['dragenter', 'dragover'].forEach(function (ev) {
    dropZone.addEventListener(ev, function (e) {
      e.preventDefault();
      dropZone.classList.add('drag');
    });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    dropZone.addEventListener(ev, function (e) {
      e.preventDefault();
      dropZone.classList.remove('drag');
    });
  });
  dropZone.addEventListener('drop', function (e) {
    var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) handleImageFile(f);
  });

  /* ---------- 二维码 ---------- */
  var qrText = document.getElementById('qrText');
  var qrSize = document.getElementById('qrSize');
  var qrRun = document.getElementById('qrRun');
  var qrResult = document.getElementById('qrResult');
  var qrImg = document.getElementById('qrImg');
  var qrDownload = document.getElementById('qrDownload');

  qrRun.addEventListener('click', function () {
    var text = qrText.value.trim();
    if (qrMode && qrMode.value === 'wifi') {
      var ssid = wifiSsid.value.trim();
      if (!ssid) { toast('先填网络名'); wifiSsid.focus(); return; }
      var enc = wifiEnc.value;
      text = 'WIFI:T:' + enc + ';S:' + escapeWifi(ssid) + ';' +
        (enc === 'nopass' ? '' : 'P:' + escapeWifi(wifiPass.value) + ';') + ';';
    }
    if (!text) { toast('先输入内容'); qrText.focus(); return; }
    try {
      var qr = qrcode(0, 'M');
      qr.addData(text);
      qr.make();
      var cell = parseInt(qrSize.value, 10) || 12;
      var margin = 4;
      var count = qr.getModuleCount();
      var px = (count + margin * 2) * cell;
      var canvas = document.createElement('canvas');
      canvas.width = px;
      canvas.height = px;
      var ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, px, px);
      ctx.fillStyle = '#0a0b10';
      for (var r = 0; r < count; r++) {
        for (var c = 0; c < count; c++) {
          if (qr.isDark(r, c)) {
            ctx.fillRect((c + margin) * cell, (r + margin) * cell, cell, cell);
          }
        }
      }
      var url = canvas.toDataURL('image/png');
      qrImg.src = url;
      qrDownload.href = url;
      qrResult.hidden = false;
      qrDownload.hidden = false;
      toast('二维码已生成');
    } catch (err) {
      toast('内容太长，生成失败');
    }
  });

  /* ---------- 文本工具 ---------- */
  var textInput = document.getElementById('textInput');
  var textChars = document.getElementById('textChars');
  var textNoSpace = document.getElementById('textNoSpace');
  var textLines = document.getElementById('textLines');

  function updateTextStats() {
    var v = textInput.value;
    textChars.textContent = v.length;
    textNoSpace.textContent = v.replace(/\s/g, '').length;
    textLines.textContent = v ? v.split(/\r?\n/).length : 0;
  }
  textInput.addEventListener('input', updateTextStats);
  updateTextStats();

  document.querySelectorAll('[data-op]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var op = btn.getAttribute('data-op');
      var v = textInput.value;
      if (op === 'upper') {
        v = v.toUpperCase();
      } else if (op === 'lower') {
        v = v.toLowerCase();
      } else if (op === 'trim') {
        v = v.split(/\r?\n/).filter(function (l) { return l.trim() !== ''; }).join('\n');
      } else if (op === 'dedupe') {
        var seen = {};
        var out = [];
        v.split(/\r?\n/).forEach(function (l) {
          if (!seen[l]) { seen[l] = true; out.push(l); }
        });
        v = out.join('\n');
      } else if (op === 'reverse') {
        v = v.split('').reverse().join('');
      }
      textInput.value = v;
      updateTextStats();
      toast('已' + btn.textContent);
    });
  });

  function fallbackCopy() {
    textInput.select();
    try {
      document.execCommand('copy');
      toast('已复制');
    } catch (e) {
      toast('复制失败，请长按手动复制');
    }
  }
  document.getElementById('textCopy').addEventListener('click', function () {
    if (!textInput.value) { toast('没有内容'); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(textInput.value).then(function () { toast('已复制'); }, fallbackCopy);
    } else {
      fallbackCopy();
    }
  });
  document.getElementById('textClear').addEventListener('click', function () {
    textInput.value = '';
    updateTextStats();
    textInput.focus();
  });

  /* ---------- 随机决定 ---------- */
  var pickInput = document.getElementById('pickInput');
  var pickResult = document.getElementById('pickResult');
  var pickRun = document.getElementById('pickRun');
  var pickTimer = null;

  function randomInt(n) {
    if (window.crypto && window.crypto.getRandomValues) {
      var a = new Uint32Array(1);
      window.crypto.getRandomValues(a);
      return a[0] % n;
    }
    return Math.floor(Math.random() * n);
  }

  pickRun.addEventListener('click', function () {
    var list = pickInput.value.split(/\r?\n/)
      .map(function (s) { return s.trim(); })
      .filter(Boolean);
    if (!list.length) { toast('先写几个选项'); pickInput.focus(); return; }
    if (pickTimer) clearInterval(pickTimer);
    var ticks = 0;
    pickResult.classList.remove('win');
    pickTimer = setInterval(function () {
      pickResult.textContent = list[randomInt(list.length)];
      ticks++;
      if (ticks > 12) {
        clearInterval(pickTimer);
        pickTimer = null;
        pickResult.textContent = list[randomInt(list.length)];
        pickResult.classList.add('win');
      }
    }, 60);
  });
  document.getElementById('pickClear').addEventListener('click', function () {
    pickInput.value = '';
    pickResult.textContent = '—';
    pickResult.classList.remove('win');
  });

  /* ---------- 二维码：Wi-Fi 模式 ---------- */
  var qrMode = document.getElementById('qrMode');
  var qrWifiFields = document.getElementById('qrWifiFields');
  var wifiSsid = document.getElementById('wifiSsid');
  var wifiPass = document.getElementById('wifiPass');
  var wifiEnc = document.getElementById('wifiEnc');

  function escapeWifi(s) {
    return String(s).replace(/([\\;,:"])/g, '\\$1');
  }

  if (qrMode) {
    qrMode.addEventListener('change', function () {
      var wifi = qrMode.value === 'wifi';
      qrWifiFields.hidden = !wifi;
      qrText.hidden = wifi;
    });
  }

  /* ---------- 通用复制 ---------- */
  function copyText(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        toast(okMsg || '已复制');
      }, function () {
        toast('复制失败');
      });
      return;
    }
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      toast(okMsg || '已复制');
    } catch (e) {
      toast('复制失败');
    }
    document.body.removeChild(ta);
  }

  /* ---------- 简历生成 ---------- */
  var rsFields = ['rsName', 'rsRole', 'rsContact', 'rsAbout', 'rsExp', 'rsEdu', 'rsSkills'];
  var resumePreview = document.getElementById('resumePreview');

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function splitLines(v) {
    return v.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
  }

  function renderResume() {
    if (!resumePreview) return;
    var name = document.getElementById('rsName').value.trim();
    var role = document.getElementById('rsRole').value.trim();
    var contact = document.getElementById('rsContact').value.trim();
    var about = document.getElementById('rsAbout').value.trim();
    var exp = splitLines(document.getElementById('rsExp').value);
    var edu = splitLines(document.getElementById('rsEdu').value);
    var skills = document.getElementById('rsSkills').value.split(/[,，、]/)
      .map(function (s) { return s.trim(); }).filter(Boolean);

    var html = '<div class="r-head">' +
      '<h1>' + (esc(name) || '你的名字') + '</h1>' +
      (role ? '<p class="r-role">' + esc(role) + '</p>' : '') +
      (contact ? '<p class="r-contact">' + esc(contact) + '</p>' : '') +
      '</div>';

    if (about) {
      html += '<div class="r-sec"><h2>简介</h2><p>' + esc(about) + '</p></div>';
    }

    if (exp.length) {
      html += '<div class="r-sec"><h2>经历</h2>' + exp.map(function (line) {
        var p = line.split(/[|｜]/).map(function (s) { return s.trim(); });
        return '<div class="r-item"><div class="r-item-head"><strong>' + esc(p[0] || '') + '</strong>' +
          (p[2] ? '<span>' + esc(p[2]) + '</span>' : '') + '</div>' +
          (p[1] ? '<div class="r-item-sub">' + esc(p[1]) + '</div>' : '') +
          (p[3] ? '<p>' + esc(p[3]) + '</p>' : '') + '</div>';
      }).join('') + '</div>';
    }

    if (edu.length) {
      html += '<div class="r-sec"><h2>教育</h2>' + edu.map(function (line) {
        var p = line.split(/[|｜]/).map(function (s) { return s.trim(); });
        return '<div class="r-item"><div class="r-item-head"><strong>' + esc(p[0] || '') + '</strong>' +
          (p[2] ? '<span>' + esc(p[2]) + '</span>' : '') + '</div>' +
          (p[1] ? '<div class="r-item-sub">' + esc(p[1]) + '</div>' : '') + '</div>';
      }).join('') + '</div>';
    }

    if (skills.length) {
      html += '<div class="r-sec"><h2>技能</h2><div class="r-skills">' +
        skills.map(function (s) { return '<span>' + esc(s) + '</span>'; }).join('') + '</div></div>';
    }

    resumePreview.innerHTML = html;
  }

  rsFields.forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener('input', renderResume);
  });
  if (resumePreview) renderResume();

  var rsDemo = document.getElementById('rsDemo');
  if (rsDemo) {
    rsDemo.addEventListener('click', function () {
      document.getElementById('rsName').value = 'zy';
      document.getElementById('rsRole').value = '独立创作者 · 设计 / 影像 / 网页';
      document.getElementById('rsContact').value = 'hello@zy.studio · 中国';
      document.getElementById('rsAbout').value = '相信风格比技巧更值钱，作品比头衔更有分量。';
      document.getElementById('rsExp').value = '个人工作室｜独立创作人｜2022 - 至今｜品牌视觉、短片、网页与内容创作\n某创意公司｜视觉设计师｜2020 - 2022｜负责品牌项目与活动视觉';
      document.getElementById('rsEdu').value = '某某大学｜视觉传达设计｜2016 - 2020';
      document.getElementById('rsSkills').value = '品牌设计, 海报, 摄影, 剪辑, HTML / CSS, 动效';
      renderResume();
      toast('已填入示例，可直接改');
    });
  }

  var rsPrint = document.getElementById('rsPrint');
  if (rsPrint) {
    rsPrint.addEventListener('click', function () {
      var area = document.getElementById('printArea');
      if (!area) {
        area = document.createElement('div');
        area.id = 'printArea';
        document.body.appendChild(area);
      }
      area.innerHTML = '<div class="resume">' + resumePreview.innerHTML + '</div>';
      window.print();
    });
  }
  window.addEventListener('afterprint', function () {
    var area = document.getElementById('printArea');
    if (area) area.innerHTML = '';
  });

  /* ---------- 配色 / 渐变 ---------- */
  var colA = document.getElementById('colA');
  var colB = document.getElementById('colB');
  var colAngle = document.getElementById('colAngle');
  var colAngleVal = document.getElementById('colAngleVal');
  var gradPreview = document.getElementById('gradPreview');
  var gradCode = document.getElementById('gradCode');

  function updateGradient() {
    if (!gradPreview) return;
    var a = colA.value;
    var b = colB.value;
    var deg = parseInt(colAngle.value, 10) || 0;
    var css = 'linear-gradient(' + deg + 'deg, ' + a + ', ' + b + ')';
    gradPreview.style.background = css;
    gradCode.textContent = css;
    colAngleVal.textContent = deg + '°';
  }
  if (colA) {
    [colA, colB, colAngle].forEach(function (el) {
      el.addEventListener('input', updateGradient);
    });
    updateGradient();
  }

  var colCopy = document.getElementById('colCopy');
  if (colCopy) {
    colCopy.addEventListener('click', function () {
      copyText('background: ' + gradCode.textContent + ';', 'CSS 已复制');
    });
  }

  var colRandom = document.getElementById('colRandom');
  if (colRandom) {
    colRandom.addEventListener('click', function () {
      function randHex() {
        return '#' + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0');
      }
      colA.value = randHex();
      colB.value = randHex();
      colAngle.value = Math.floor(Math.random() * 361);
      updateGradient();
    });
  }

  var colReset = document.getElementById('colReset');
  if (colReset) {
    colReset.addEventListener('click', function () {
      colA.value = '#7c5cff';
      colB.value = '#22d3ee';
      colAngle.value = '135';
      updateGradient();
    });
  }

  /* ---------- 开发者工具 ---------- */
  var devMode = document.getElementById('devMode');
  var devInput = document.getElementById('devInput');
  var devOutput = document.getElementById('devOutput');

  function devTransform(mode, text) {
    if (mode === 'json-fmt') return JSON.stringify(JSON.parse(text), null, 2);
    if (mode === 'json-min') return JSON.stringify(JSON.parse(text));
    if (mode === 'b64enc') return btoa(unescape(encodeURIComponent(text)));
    if (mode === 'b64dec') return decodeURIComponent(escape(atob(text.trim())));
    if (mode === 'urlenc') return encodeURIComponent(text);
    if (mode === 'urldec') return decodeURIComponent(text);
    if (mode === 'ts') {
      var n = Number(text.trim());
      if (!isFinite(n)) throw new Error('不是有效时间戳');
      if (n < 1e12) n *= 1000;
      var d = new Date(n);
      var pad = function (x) { return String(x).padStart(2, '0'); };
      return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' +
        pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
    }
    return text;
  }

  var devRun = document.getElementById('devRun');
  if (devRun) {
    devRun.addEventListener('click', function () {
      var text = devInput.value;
      if (!text.trim()) { toast('先输入内容'); devInput.focus(); return; }
      try {
        devOutput.value = devTransform(devMode.value, text);
        toast('完成');
      } catch (e) {
        devOutput.value = '';
        toast('处理失败：' + (e && e.message ? e.message : '格式不对'));
      }
    });
  }

  var devCopy = document.getElementById('devCopy');
  if (devCopy) {
    devCopy.addEventListener('click', function () {
      if (!devOutput.value) { toast('没有结果'); return; }
      copyText(devOutput.value, '结果已复制');
    });
  }

  var devClear = document.getElementById('devClear');
  if (devClear) {
    devClear.addEventListener('click', function () {
      devInput.value = '';
      devOutput.value = '';
      devInput.focus();
    });
  }
})();
