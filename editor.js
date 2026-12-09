(() => {
  const form = document.getElementById('editor');
  const panel = document.getElementById('work-panel');
  const showPanel = document.getElementById('show-panel');
  const hidePanel = document.getElementById('hide-panel');
  const greeting = document.getElementById('greeting-text');
  const greetingFont = document.getElementById('greeting-font');
  const treeColor = document.getElementById('tree-color');
  const customTreeColor = document.getElementById('custom-tree-color');
  treeColor.addEventListener('input',()=>{customTreeColor.checked=true;});
  const poem = document.getElementById('poem-text');
  const copyTemplate = document.getElementById('copy-template');
  const copyHint = document.getElementById('copy-hint');
  const copyPresets = {
    winter: { greeting: greeting.value, poem: poem.value },
    friend: { greeting: 'To My Friend', poem: `TO：我亲爱的朋友

圣诞快乐！

这一年，谢谢你陪我分享快乐，
也接住那些说不出口的疲惫。
有些日子平平无奇，
却因为有你而值得记住。

愿新的一年，我们依然有说不完的话，
有想见就见的勇气，
有一起去看的风景，
也有各自闪闪发光的生活。

愿你常常开心，偶尔幸运，
每天都被生活温柔以待。
下一个圣诞，我们还要一起过。` },
    love: { greeting: 'With Love', poem: `TO：我心动的你

圣诞快乐！

今年的圣诞愿望不多，
想和你看一场雪，
想牵着你的手走过亮起彩灯的街道，
想把每个普通的日子都过成纪念日。

如果星星能够寄出心意，
这一整片银河，都是写给你的信。
如果烟花能够替我说话，
每一次绽放，都在说我喜欢你。

愿以后的冬天，
身边有你，眼里有光，
故事很长，我们慢慢写。` },
    healing: { greeting: 'Be Happy', poem: `TO：努力生活的你

圣诞快乐！

这一年辛苦了。
那些独自走过的路，
那些咬牙坚持的时刻，
都值得一份温柔的奖励。

不必每一天都很厉害，
也不必急着成为谁期待的样子。
好好吃饭，好好睡觉，
把心事交给晚风，把疲惫留在昨天。

愿往后的日子，
小事有欢喜，大事有底气。
愿你平安、自在，
永远拥有重新出发的勇气。` },
    fun: { greeting: 'Ho Ho Ho', poem: `TO：今年最可爱的你

圣诞快乐！

叮！你的专属圣诞好运礼包已送达。
里面装着快乐无限、烦恼清零，
还有三份甜甜的惊喜，
以及一棵永远不会掉叶子的圣诞树。

愿你的钱包越来越鼓，
奶茶永远不踩雷，
想买的东西刚好打折，
想见的人刚好有空。

记得点击礼物盒查收心意！
新的一年继续做快乐的小朋友，
好运常驻，开心翻倍！` }
  };
  copyTemplate.addEventListener('change', () => {
    const preset = copyPresets[copyTemplate.value];
    if (!preset) {
      copyHint.textContent = '自由编辑下方文字，点击预览即可查看效果。';
      return;
    }
    greeting.value = preset.greeting;
    poem.value = preset.poem;
    copyHint.textContent = '已填入模板，可修改称呼及祝福，点击预览生效。';
  });
  for (const field of [greeting,poem]) field.addEventListener('input', () => {
    copyTemplate.value = 'custom';
    copyHint.textContent = '已自定义文案，点击预览查看效果。';
  });
  const template = document.getElementById('tree-template');
  const themes = document.getElementById('tree-themes');
  const silverOptions = document.getElementById('silver-options');
  const silverTheme = document.getElementById('silver-theme');
  const fireworksOptions = document.getElementById('fireworks-options');
  const fireworksTheme = document.getElementById('fireworks-theme');
  const photoFile = document.getElementById('photo-file');
  const photoList = document.getElementById('photo-list');
  const photoCount = document.getElementById('photo-count');
  const photoFeedback = document.getElementById('photo-feedback');
  const addPhotos = document.getElementById('add-photos');
  const photos = [];
  let giftVideos = [];
  const giftVideoFile = document.getElementById('gift-video-file');
  const giftVideoFeedback = document.getElementById('gift-video-feedback');
  giftVideoFile.addEventListener('change', () => {
    const files = Array.from(giftVideoFile.files);
    if (files.length > 5 || files.reduce((n,f)=>n+f.size,0) > 20*1024*1024 || files.some(f=>!/^video\/(mp4|webm)$/i.test(f.type) && !/\.(mp4|webm)$/i.test(f.name))) {
      giftVideoFile.value = ''; giftVideos = []; void refreshVideos(); giftVideoFeedback.textContent = '请选择最多 5 段 MP4 或 WebM，总计不超过 20 MB。'; return;
    }
    giftVideos = files; void refreshVideos();
    giftVideoFeedback.textContent = files.length ? '已选择：'+files.map(f=>f.name).join('、') : '未添加视频。';
  });
  document.getElementById('clear-gift-videos').addEventListener('click',()=>{giftVideos=[];void refreshVideos();giftVideoFile.value='';giftVideoFeedback.textContent='已清空视频。';});
  function readGiftVideo(file) {
    return new Promise((resolve,reject)=>{const reader=new FileReader(); reader.onload=()=>resolve({type:'video', name:file.name, src:String(reader.result).replace(/^data:[^;,]*/,/\.webm$/i.test(file.name)?'data:video/webm':'data:video/mp4')});reader.onerror=()=>reject(new Error('读取视频失败：'+file.name));reader.readAsDataURL(file);});
  }
  const photoLimit = 8;
  const musicMode = document.getElementById('music-mode');
  const picker = document.getElementById('music-picker');
  const musicFile = document.getElementById('music-file');
  const musicCaption = document.getElementById('music-caption');
  const previewButton = document.getElementById('preview-button');
  const exportButton = document.getElementById('export-button');
  const status = document.getElementById('editor-status');
  const previewAudio = new Audio();
  previewAudio.volume = 0.5;
  previewAudio.loop = true;
  window.noelPreviewAudio = previewAudio;
  let previewAudioFile;
  let previewAudioUrl;
  let frame = document.getElementById('preview');
  let assetsRequest;
  let audioRequest;
  let busy = false;
  let readingPhotos = false;
  const revision = '20261209-r14';
  const versioned = path => path + (path.includes('?')?'&':'?') + 'v=' + revision;
  let cachedVideos=[], videoRevision=0;
  function syncAlbum() {
    try {
      const album=frame.contentWindow?.noelGift;
      if(album)album.setItems([...photos.map(({src,name})=>({type:'image',src,name})),...cachedVideos]);
    } catch(error) { console.warn('Gift album sync:',error); }
  }
  frame.addEventListener('load',syncAlbum);
  async function refreshVideos() {
    const stamp=++videoRevision;
    cachedVideos=[];
    syncAlbum();
    try {
      const result=await Promise.all(giftVideos.map(readGiftVideo));
      if(stamp===videoRevision){cachedVideos=result;syncAlbum();if(result.length)giftVideoFeedback.textContent='已加入礼盒 '+result.length+' 段视频，收起面板即可观看。';}
    }catch(error){if(stamp===videoRevision)giftVideoFeedback.textContent=error.message;}
  }


  function setPanel(open) {
    panel.hidden = !open;
    showPanel.hidden = open;
    showPanel.setAttribute('aria-expanded', String(open));
    (open ? hidePanel : showPanel).focus();
  }

  showPanel.addEventListener('click', () => setPanel(true));
  hidePanel.addEventListener('click', () => setPanel(false));

  function showTemplateOptions() {
    themes.hidden = themes.disabled = template.value !== 'heart';
    silverOptions.hidden = template.value !== 'silver';
    fireworksOptions.hidden = template.value !== 'fireworks';
    updateActionButtons();
  }

  template.addEventListener('change', showTemplateOptions);
  showTemplateOptions();

  function updateActionButtons() {
    previewButton.disabled = exportButton.disabled = busy || readingPhotos;
  }

  function renderPhotoList() {
    photoCount.textContent = photos.length + ' / ' + photoLimit;
    syncAlbum();
    addPhotos.disabled = readingPhotos || photos.length >= photoLimit;
    photoList.hidden = photos.length === 0;
    photoList.replaceChildren(...photos.map((photo, index) => {
      const row = document.createElement('li');
      const thumb = document.createElement('img');
      thumb.src = photo.src;
      thumb.alt = '';
      const name = document.createElement('span');
      name.className = 'photo-name';
      name.textContent = name.title = photo.name;
      const remove = document.createElement('button');
      remove.textContent = '删除';
      remove.type = 'button';
      remove.className = 'quiet';
      remove.setAttribute('aria-label', '删除 ' + photo.name);
      remove.addEventListener('click', () => {
        photos.splice(index, 1);
        photoFeedback.textContent = '已删除 ' + photo.name;
        renderPhotoList();
        (photoList.children[index]?.lastElementChild || addPhotos).focus();
      });
      row.append(thumb, name, remove);
      return row;
    }));
  }

  async function readPhoto(file) {
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const ratio = Math.min(1, 1440 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
      const context = canvas.getContext('2d');
      context.fillStyle = '#fff8ec';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return { name: file.name, src: canvas.toDataURL('image/jpeg', 0.9), aspect: canvas.width / canvas.height };
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  addPhotos.addEventListener('click', () => photoFile.click());
  photoFile.addEventListener('change', async () => {
    const files = Array.from(photoFile.files);
    photoFile.value = '';
    if (!files.length || readingPhotos) return;
    const available = photoLimit - photos.length;
    readingPhotos = addPhotos.disabled = true;
    updateActionButtons();
    photoFeedback.textContent = '正在读取照片…';
    const results = await Promise.allSettled(files.slice(0, available).map(readPhoto));
    for (const result of results) {
      if (result.status === 'fulfilled') photos.push(result.value);
    }
    const failed = results.filter(result => result.status === 'rejected').length;
    const messages = ['已加入礼盒 ' + (results.length - failed) + ' 张；收起面板即可点击礼物查看'];
    if (files.length > available) messages.push('最多可挂 ' + photoLimit + ' 张');
    if (failed) messages.push(failed + ' 张无法读取，请使用 JPG、PNG 或 WebP');
    photoFeedback.textContent = messages.join('。');
    readingPhotos = false;
    updateActionButtons();
    renderPhotoList();
  });

  function report(message, state = 'ready') {
    status.textContent = message;
    status.dataset.state = state;
  }

  function showMusicPicker() {
    const custom = musicMode.value === 'custom';
    picker.hidden = !custom;
    musicFile.required = custom;
  }

  musicMode.addEventListener('change', showMusicPicker);
  musicFile.addEventListener('change', () => {
    audioRequest = undefined;
    const file = musicFile.files[0];
    musicCaption.textContent = file?.name || '';
    musicCaption.hidden = !file;
  });
  showMusicPicker();

  async function fetchText(path) {
    const response=await fetch(versioned(path));
    if(!response.ok)throw Error('资源加载失败：'+path);
    return response.text();
  }
  async function loadLiveAssets(settings, previewing) {
    if(location.protocol==='file:')return loadAssets();
    const scene=await fetchText('scene.html');
    if(previewing)return {scene,scripts:{},notices:{},audio:versioned('soundtrack.mp3'),external:true};
    const doc=new DOMParser().parseFromString(scene,'text/html');
    const paths=Array.from(doc.querySelectorAll('script[src]'),s=>s.getAttribute('src')).filter(p=>!(p==='vendor/hanzi-medians.js'&&!/\p{Script=Han}/u.test(settings.greeting))&&!(p==='silver.js'&&settings.template!=='silver')&&!(p==='fireworks.js'&&settings.template!=='fireworks')&&!(p==='music.js'&&settings.mode==='none'));
    const notices={'vendor/three.min.js':'vendor/LICENSE-three.txt','tree.js':'LICENSE-interactive-xmas-tree.txt','vendor/hanzi-medians.js':'vendor/ARPHICPL.TXT','vendor/hershey-latin.js':'vendor/HERSHEY-NOTICE.txt'};
    const scripts=Object.fromEntries(await Promise.all(paths.map(async p=>[p,await fetchText(p)])));
    const credits=Object.fromEntries(await Promise.all(paths.filter(p=>notices[p]).map(async p=>[p,await fetchText(notices[p])])));
    let audio;
    if(settings.mode==='default'){
      const response=await fetch(versioned('soundtrack.mp3'));if(!response.ok)throw Error('音乐加载失败');
      audio=await fileAsAudio(new File([await response.blob()],'soundtrack.mp3',{type:'audio/mpeg'}));
    }
    return {scene,scripts,notices:credits,audio};
  }
  function loadAssets() {
    if (!assetsRequest) {
      assetsRequest = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'editor-assets.js';
        script.onload = () => {
          if (window.noelExportAssets?.scene) resolve(window.noelExportAssets);
          else reject(new Error('作品资源包格式有误。'));
        };
        script.onerror = () => reject(new Error('找不到作品资源包，请保留项目文件夹中的文件。'));
        document.head.append(script);
      }).catch(error => {
        assetsRequest = undefined;
        throw error;
      });
    }
    return assetsRequest;
  }

  function fileAsAudio(file) {
    if (audioRequest?.file !== file) {
      const data = new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const types = {mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', aac: 'audio/aac',
            ogg: 'audio/ogg', opus: 'audio/ogg', flac: 'audio/flac'};
          const extension = file.name.split('.').at(-1).toLowerCase();
          const mime = /^audio\/[a-z0-9.+-]+$/i.test(file.type) ? file.type : types[extension];
          if (!mime || typeof reader.result !== 'string') {
            reject(new Error('请选择浏览器支持的音频文件。'));
            return;
          }
          resolve(reader.result.replace(/^data:[^;,]*/, 'data:' + mime));
        };
        reader.onerror = () => reject(new Error('读取音乐文件失败，请重新选择。'));
        reader.readAsDataURL(file);
      });
      audioRequest = { file, data };
    }
    return audioRequest.data;
  }

  function writePoem(doc, words) {
    const copy = doc.querySelector('.poem-copy');
    copy.replaceChildren();
    const paragraphs = words.trim().split(/\n[ \t]*\n+/u).filter(Boolean);
    if (paragraphs.length === 0) {
      const region = copy.closest('.wish-panel');
      region.setAttribute('aria-hidden', 'true');
      region.querySelector('.poem-window').removeAttribute('tabindex');
      return;
    }

    for (const [index, paragraph] of paragraphs.entries()) {
      const element = doc.createElement('p');
      if (index === 0 && /^to\s*[:：]/iu.test(paragraph)) element.className = 'wish-to';
      if (/^(圣诞快乐|merry christmas)[！!]?$/iu.test(paragraph)) element.className = 'wish-salute';
      for (const [lineIndex, line] of paragraph.split('\n').entries()) {
        if (lineIndex > 0) element.append(doc.createElement('br'));
        element.append(doc.createTextNode(line.trim()));
      }
      copy.append(element);
    }
  }

  function scriptText(source) {
    return source.replace(/<\/script/gi, '<\\/script');
  }

  function buildDocument(settings, assets, audio, previewing) {
    const doc = new DOMParser().parseFromString(assets.scene, 'text/html');
    doc.documentElement.dataset.treeTemplate = settings.template;
    doc.documentElement.dataset.treeTheme = settings.theme;
    doc.documentElement.dataset.greetingFont = settings.greetingFont || 'handwritten';
    if(settings.treeColor)doc.documentElement.dataset.treeColor=settings.treeColor;
    if (settings.photos.length) {
      const photoData = doc.createElement('script');
      photoData.id = 'tree-photos';
      photoData.type = 'application/json';
      photoData.textContent = JSON.stringify(settings.photos).replace(/</g,'\\u003c');
      doc.head.append(photoData);
    }
    if (settings.media.length) {
      const data = doc.createElement('script'); data.id='gift-media'; data.type='application/json'; data.textContent=JSON.stringify(settings.media).replace(/</g,'\\u003c'); doc.head.append(data);
    }
    doc.title = settings.greeting;
    doc.querySelector('#handwritten-greeting').textContent = settings.greeting;
    writePoem(doc, settings.poem);
    doc.querySelectorAll('link[rel="stylesheet"]').forEach(link => link.remove());

    if (audio) {
      const soundtrack = doc.querySelector('#soundtrack');
      soundtrack.setAttribute('src', audio);
      if (previewing) {
        doc.documentElement.dataset.previewAudio = 'true';
        soundtrack.preload = 'none';
      }
    } else {
      doc.querySelector('#soundtrack').remove();
      doc.querySelector('#sound-toggle').remove();
    }

    const notices = [];
    for (const script of doc.querySelectorAll('script[src]')) {
      const path = script.getAttribute('src');
      if ((path === 'music.js' && !audio) || (path === 'silver.js' && settings.template !== 'silver') ||
          (path === 'fireworks.js' && settings.template !== 'fireworks') ||
          (path === 'vendor/hanzi-medians.js' && !/\p{Script=Han}/u.test(settings.greeting))) {
        script.remove();
        continue;
      }
      if (previewing && assets.external) { script.setAttribute('src',versioned(path)); continue; }
      if (typeof assets.scripts[path] !== 'string') throw new Error('缺少作品脚本：' + path);
      script.removeAttribute('src');
      script.textContent = '\n' + scriptText(assets.scripts[path]) + '\n';
      if (assets.notices[path]) notices.push(assets.notices[path].trim());
    }
    if (notices.length) {
      const credits = doc.createElement('script');
      credits.id = 'third-party-notices';
      credits.type = 'text/plain';
      credits.textContent = '\n' + scriptText(notices.join('\n\n')) + '\n';
      doc.head.append(credits);
    }

    return '<!doctype html>\n' + doc.documentElement.outerHTML;
  }

  function startPreviewMusic(mode, file) {
    const oldScene = frame.contentDocument;
    const oldAudio = oldScene?.getElementById('soundtrack');
    if (oldAudio && !oldScene.documentElement.dataset.previewAudio) {
      previewAudio.muted = oldAudio.muted;
      oldAudio.pause();
    }
    previewAudio.pause();
    if (mode === 'none') return;
    if (previewAudioFile !== file || !previewAudio.hasAttribute('src')) {
      if (previewAudioUrl) URL.revokeObjectURL(previewAudioUrl);
      previewAudioFile = file;
      previewAudioUrl = file ? URL.createObjectURL(file) : undefined;
      previewAudio.src = previewAudioUrl || 'soundtrack.mp3';
    }
    previewAudio.currentTime = 0;
    previewAudio.play().catch(() => {});
  }

  function playPreview(html) {
    const replacement = frame.cloneNode(false);
    replacement.removeAttribute('src');
    replacement.srcdoc = html;
    replacement.addEventListener('load', () => {
      if (frame === replacement) {syncAlbum();report('已更新预览，点击礼物盒查看回忆。');}
    }, { once: true });
    frame.replaceWith(replacement);
    frame = replacement;
  }

  function download(html) {
    const file = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'noel-christmas.html';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  async function apply(action) {
    if (previewButton.disabled || !form.reportValidity()) return;
    const isSilver = template.value === 'silver';
    const settings = {
      greeting: greeting.value.trim(),
      greetingFont: greetingFont.value,
      treeColor: customTreeColor.checked ? treeColor.value : null,
      poem: poem.value.replace(/\r\n?/gu, '\n'),
      template: template.value,
      theme: isSilver ? silverTheme.value : template.value === 'fireworks' ? fireworksTheme.value : form.elements['tree-theme'].value,
      photos: template.value === "heart" ? [] : photos.slice(0,6).map(({ src, aspect }) => ({ src, aspect })),
      media: photos.map(({src,name})=>({type:'image',src,name})),
      mode: musicMode.value
    };
    if (!settings.greeting) {
      report('请填写左侧手写文字。', 'error');
      greeting.focus();
      return;
    }

    const selectedFile = musicFile.files[0];
    if (action === 'preview') startPreviewMusic(settings.mode, settings.mode === 'custom' ? selectedFile : undefined);
    busy = true;
    updateActionButtons();
    report(action === 'preview' ? '正在更新预览…' : '正在打包 HTML…');
    try {
      const [assets, custom] = await Promise.all([
        loadLiveAssets(settings,action === 'preview'),
        settings.mode === 'custom' ? fileAsAudio(selectedFile) : undefined
      ]);
      settings.media.push(...(cachedVideos.length===giftVideos.length ? cachedVideos : await Promise.all(giftVideos.map(readGiftVideo))));
      const audio = settings.mode === 'default' ? assets.audio : custom;
      const html = buildDocument(settings, assets, audio, action === 'preview');
      if (action === 'preview') { playPreview(html); setPanel(false); }
      else {
        download(html);
        report('已开始下载，可离线打开成品 HTML。');
      }
    } catch (error) {
      report(error.message || '操作失败，请重试。', 'error');
    } finally {
      busy = false;
      updateActionButtons();
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    void apply('preview');
  });
  exportButton.addEventListener('click', () => { void apply('export'); });
})();
