// 发音跟读：本地音频分析（不依赖语音识别）
// 分析用户录音的音量、时长、音节节奏、音高起伏、停顿，给出分数与练习建议。

const IPA_VOWELS = /[aeiouæɑʌəɛɜɪɔʊy]/;
export function syllablesFromPh(ph) {
  let s = String(ph || '').trim().replace(/^\/+|\/+$/g, '');
  if (!s) return 0;
  s = s.replace(/[ˈˌː.]/g, '').replace(/[()]/g, '');
  let count = 0;
  let inVowel = false;
  for (const ch of s) {
    const isV = IPA_VOWELS.test(ch.toLowerCase());
    if (isV && !inVowel) count += 1;
    inVowel = isV;
  }
  return count;
}

// 从音标里找重读音节的位置（0 开始）；没有重音标记返回 -1
export function stressIndexFromPh(ph) {
  const s = String(ph || '').trim().replace(/^\/+|\/+$/g, '');
  if (!s) return -1;
  let syl = 0, inVowel = false, pending = null, pendingSec = false;
  let primary = -1, secondary = -1;
  for (const raw of s) {
    if (raw === 'ˈ') { pending = syl; pendingSec = false; continue; }
    if (raw === 'ˌ') { pending = syl; pendingSec = true; continue; }
    const ch = raw.toLowerCase();
    if (ch === 'ː' || ch === '.' || ch === '(' || ch === ')') continue;
    const isV = IPA_VOWELS.test(ch);
    if (isV) {
      if (!inVowel) {
        if (pending !== null) {
          if (pendingSec) { if (secondary < 0) secondary = syl; }
          else if (primary < 0) primary = syl;
          pending = null; pendingSec = false;
        }
        syl += 1;
      }
      inVowel = true;
    } else inVowel = false;
  }
  return primary >= 0 ? primary : secondary;
}

// 把录音样本编码成 16-bit 单声道 WAV，供页面回放
export function encodeWav(samples, sampleRate) {
  const sr = sampleRate || 44100;
  const n = samples ? samples.length : 0;
  const buf = new ArrayBuffer(44 + n * 2);
  const dv = new DataView(buf);
  const writeStr = (off, str) => { for (let i = 0; i < str.length; i++) dv.setUint8(off + i, str.charCodeAt(i)); };
  writeStr(0, 'RIFF');
  dv.setUint32(4, 36 + n * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  dv.setUint32(16, 16, true);
  dv.setUint16(20, 1, true); // PCM
  dv.setUint16(22, 1, true); // mono
  dv.setUint32(24, sr, true);
  dv.setUint32(28, sr * 2, true);
  dv.setUint16(32, 2, true);
  dv.setUint16(34, 16, true);
  writeStr(36, 'data');
  dv.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    dv.setInt16(44 + i * 2, v < 0 ? Math.round(v * 32768) : Math.round(v * 32767), true);
  }
  return buf;
}

export function estimateSyllables(word, ph) {
  const phCount = syllablesFromPh(ph);
  const letters = String(word || '').toLowerCase().replace(/[^a-z]/g, '');
  let letterCount = 0;
  let inV = false;
  for (const ch of letters) {
    const v = /[aeiouy]/.test(ch);
    if (v && !inV) letterCount += 1;
    inV = v;
  }
  if (/e$/.test(letters) && !/[^aeiou]le$/.test(letters) && letterCount > 1) letterCount -= 1;
  const best = Math.max(phCount, letterCount, 1);
  return Math.max(1, Math.min(6, best));
}

function db(rms) {
  if (rms <= 1e-6) return -90;
  return Math.round(20 * Math.log10(rms) * 10) / 10;
}

function median(arr) {
  if (!arr.length) return 0;
  const s = arr.slice().sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
function percentile(arr, p) {
  if (!arr.length) return 0;
  const s = arr.slice().sort((a, b) => a - b);
  const idx = Math.max(0, Math.min(s.length - 1, Math.round((s.length - 1) * p)));
  return s[idx];
}

function estimatePitch(clip, sampleRate, fMin = 80, fMax = 500) {
  const n = clip.length;
  if (n < 64) return null;
  const lagMin = Math.max(2, Math.floor(sampleRate / fMax));
  const lagMax = Math.min(n - 2, Math.floor(sampleRate / fMin));
  if (lagMax <= lagMin) return null;
  let mean = 0;
  for (let i = 0; i < n; i++) mean += clip[i];
  mean /= n;
  let energy = 0;
  for (let i = 0; i < n; i++) { const x = clip[i] - mean; energy += x * x; }
  if (energy < 1e-8) return null;
  let bestLag = 0, bestCorr = 0;
  for (let lag = lagMin; lag <= lagMax; lag++) {
    let corr = 0, e1 = 0, e2 = 0;
    for (let i = 0; i + lag < n; i++) {
      const a = clip[i] - mean, b = clip[i + lag] - mean;
      corr += a * b; e1 += a * a; e2 += b * b;
    }
    const norm = corr / (Math.sqrt(e1 * e2) || 1);
    if (norm > bestCorr) { bestCorr = norm; bestLag = lag; }
  }
  if (bestCorr < 0.35 || !bestLag) return null;
  const f = sampleRate / bestLag;
  if (f < fMin || f > fMax) return null;
  return f;
}

export function analyzeSpeech(samples, sampleRate, opts = {}) {
  const word = opts.word || '';
  const ph = opts.ph || '';
  const expectedSyllables = estimateSyllables(word, ph);
  const sr = sampleRate || 44100;
  const n = samples ? samples.length : 0;
  const totalDuration = n / sr;
  const base = {
    score: 0, level: 'none', tips: [], segments: [], envelope: [],
    metrics: {
      duration: Math.round(totalDuration * 100) / 100,
      speakingDuration: 0,
      voicedRatio: 0,
      syllables: 0,
      expectedSyllables,
      volumeDb: -90,
      peak: 0,
      clipRatio: 0,
      pitchMean: 0,
      pitchVariation: 0,
      pauses: 0,
    },
  };
  if (!n || totalDuration < 0.05) {
    base.tips = ['没有录到声音，靠近麦克风再试一次'];
    return base;
  }

  const frameLen = Math.max(128, Math.floor(sr * 0.025));
  const hop = Math.max(64, Math.floor(sr * 0.01));
  const rmsList = [];
  let peak = 0, clipped = 0;
  for (let start = 0; start + frameLen <= n; start += hop) {
    let sum = 0;
    for (let i = start; i < start + frameLen; i++) {
      const v = samples[i];
      sum += v * v;
      const av = Math.abs(v);
      if (av > peak) peak = av;
      if (av >= 0.985) clipped += 1;
    }
    rmsList.push(Math.sqrt(sum / frameLen));
  }
  if (!rmsList.length) {
    base.tips = ['录音时间太短，读出整个单词再结束'];
    return base;
  }
  const maxRms = Math.max(...rmsList);
  if (maxRms < 0.004) {
    return { ...base, score: 0, envelope: rmsList.map(() => 0), tips: ['没有检测到清晰的说话声，靠近麦克风再试一次'] };
  }
  const sorted = rmsList.slice().sort((a, b) => a - b);
  const noise = sorted[Math.floor(sorted.length * 0.05)] || 0;
  const threshold = Math.min(maxRms * 0.5, Math.max(noise * 3, maxRms * 0.15, 0.006));
  const voiced = rmsList.map(v => v >= threshold);

  const rawSegs = [];
  let segStart = -1;
  voiced.forEach((v, i) => {
    if (v && segStart < 0) segStart = i;
    if (!v && segStart >= 0) { rawSegs.push([segStart, i - 1]); segStart = -1; }
  });
  if (segStart >= 0) rawSegs.push([segStart, voiced.length - 1]);
  const merged = [];
  for (const seg of rawSegs) {
    const last = merged[merged.length - 1];
    if (last && (seg[0] - last[1]) * hop < sr * 0.05) last[1] = seg[1];
    else merged.push([seg[0], seg[1]]);
  }
  const segObjs = merged
    .filter(([a, b]) => (b - a + 1) * hop >= sr * 0.04)
    .map(([a, b]) => {
      let sum = 0, cnt = 0;
      for (let i = a; i <= b; i++) { if (voiced[i]) { sum += rmsList[i] * rmsList[i]; cnt += 1; } }
      return { start: a * hop / sr, end: (b * hop + frameLen) / sr, rms: cnt ? Math.sqrt(sum / cnt) : 0, startFrame: a, endFrame: b };
    });
  const segments = segObjs;

  const voicedFrames = rmsList.filter((_, i) => voiced[i]);
  const avgRms = voicedFrames.length ? voicedFrames.reduce((a, b) => a + b, 0) / voicedFrames.length : 0;
  const volumeDb = db(avgRms);
  const snrDb = noise > 0.0004
    ? Math.max(0, Math.min(60, Math.round(20 * Math.log10(Math.max(avgRms, 1e-6) / noise))))
    : 60;
  const peakRound = Math.round(peak * 1000) / 1000;
  const clipRatio = clipped / Math.max(1, n) * 100;
  const speakingDuration = segments.length
    ? Math.max(segments[segments.length - 1].end - segments[0].start, 0)
    : 0;
  const voicedTime = segments.reduce((a, s) => a + (s.end - s.start), 0);
  const voicedRatio = totalDuration ? Math.round((voicedTime / totalDuration) * 100) / 100 : 0;
  let pauses = 0;
  for (let i = 1; i < segments.length; i++) {
    if (segments[i].start - segments[i - 1].end > 0.16) pauses += 1;
  }

  // 音高估计（降采样到约 12k，逐段做自相关）
  const decim = Math.max(1, Math.round(sr / 12000));
  const dsRate = sr / decim;
  const ds = [];
  for (let i = 0; i + decim <= n; i += decim) {
    let s = 0;
    for (let j = 0; j < decim; j++) s += samples[i + j];
    ds.push(s / decim);
  }
  const pitches = [];
  const segPitchLists = segments.map(() => []);
  const pFrame = Math.round(dsRate * 0.04);
  segments.forEach((seg, si) => {
    const a = Math.floor(seg.start * dsRate);
    const b = Math.floor(seg.end * dsRate);
    for (let start = a; start + pFrame <= b; start += Math.max(1, Math.round(pFrame / 2))) {
      const clip = ds.slice(start, start + pFrame);
      const f0 = estimatePitch(clip, dsRate);
      if (f0) { pitches.push(f0); segPitchLists[si].push(f0); }
    }
  });
  const pitchMean = pitches.length ? Math.round(median(pitches)) : 0;
  let pitchVariation = 0;
  if (pitches.length >= 4) {
    const lo = percentile(pitches, 0.1), hi = percentile(pitches, 0.9);
    pitchVariation = lo > 0 ? Math.round(12 * Math.log2(hi / lo) * 10) / 10 : 0;
  }

  // 连续说话时能量谷可能被合并成一个发声段；用包络峰数量补充估计音节数
  const countSyllablePeaks = (a, b) => {
    const vals = [];
    for (let i = a; i <= b; i++) vals.push(rmsList[i] || 0);
    if (vals.length < 8) return 1;
    const sm = vals.map((v, i) => (vals[i - 1] ?? v) * 0.25 + v * 0.5 + (vals[i + 1] ?? v) * 0.25);
    const mx = Math.max(...sm), mn = Math.min(...sm);
    if (mx <= 1e-5) return 1;
    const th = mn + (mx - mn) * 0.25;
    let peaks = 0, last = -99;
    const range = mx - mn;
    for (let i = 2; i < sm.length - 2; i++) {
      if (sm[i] < th || sm[i] < sm[i - 1] || sm[i] < sm[i + 1]) continue;
      let isMax = true;
      for (let k = Math.max(0, i - 3); k <= Math.min(sm.length - 1, i + 3); k++) if (sm[k] > sm[i]) { isMax = false; break; }
      if (!isMax) continue;
      const leftMin = Math.min(...sm.slice(Math.max(0, i - 5), i));
      const rightMin = Math.min(...sm.slice(i + 1, Math.min(sm.length, i + 6)));
      const prominence = sm[i] - Math.max(leftMin, rightMin);
      if (range <= 1e-5 || prominence < Math.max(range * 0.18, mx * 0.08)) continue;
      if (i - last >= 7) { peaks += 1; last = i; }
    }
    return Math.max(1, Math.min(4, peaks || 1));
  };
  const peakCount = segments.reduce((acc, seg) => acc + countSyllablePeaks(seg.startFrame, seg.endFrame), 0);
  const syllableCount = segments.length ? Math.max(segments.length, Math.min(peakCount, expectedSyllables + 2)) : 0;

  const segStats = segments.map((seg, i) => {
    const ps = segPitchLists[i];
    return {
      duration: Math.round((seg.end - seg.start) * 100) / 100,
      volumeDb: db(seg.rms),
      pitch: ps.length ? Math.round(median(ps)) : 0,
    };
  });
  const expectedStress = stressIndexFromPh(ph);
  let detectedStress = -1, stressOk = false;
  if (segments.length >= 2 && expectedStress >= 0 && expectedStress < segments.length) {
    let best = -1, bestScore = -1;
    segStats.forEach((st, i) => {
      const loud = Math.max(0, st.volumeDb + 60);
      const pRatio = st.pitch && pitchMean ? st.pitch / pitchMean : 1;
      const sc = loud * (1 + (pRatio - 1) * 0.3);
      if (sc > bestScore) { bestScore = sc; best = i; }
    });
    detectedStress = best;
    stressOk = best === expectedStress;
  }
  base.metrics = {
    duration: Math.round(totalDuration * 100) / 100,
    speakingDuration: Math.round(speakingDuration * 100) / 100,
    voicedRatio,
    syllables: syllableCount,
    voicedSegments: segments.length,
    expectedSyllables,
    volumeDb,
    snrDb,
    peak: peakRound,
    clipRatio: Math.round(clipRatio * 100) / 100,
    pitchMean,
    pitchVariation,
    pauses,
    expectedStress,
    detectedStress,
    stressOk,
    syllableStats: segStats,
  };
  const envelope = rmsList.map(v => (maxRms > 0 ? Math.min(1, v / maxRms) : 0));
  if (!segments.length) {
    return { ...base, score: 0, envelope, tips: ['没有检测到清晰的说话声，靠近麦克风再试一次'] };
  }
  let score = 100;
  const tips = [];
  if (volumeDb < -32) { score -= 18; tips.push('声音有点小，离麦克风近一点、大声一点'); }
  else if (volumeDb > -4 || clipRatio > 1.5) { score -= 8; tips.push('声音有点大或爆音，离麦克风稍微远一点'); }
  else tips.push('音量合适，声音清晰');

  if (speakingDuration < 0.22) { score -= 22; tips.push('读得太短了，把整个单词完整读出来'); }
  else {
    const per = speakingDuration / expectedSyllables;
    if (per < 0.16) { score -= 10; tips.push('读得有点急，放慢一点、把每个音读清楚'); }
    else if (per > 1.0) { score -= 8; tips.push('拖得有点长，节奏可以更紧凑'); }
    else tips.push('时长和语速合适');
  }

  const diff = Math.abs(syllableCount - expectedSyllables);
  if (diff >= 1) {
    score -= Math.min(24, 10 * diff);
    tips.push(`目标约 ${expectedSyllables} 个音节，检测到 ${syllableCount} 个音节；${syllableCount < expectedSyllables ? '可能有音节连在一起或漏读' : '可能多读了音或中间停顿被分开'}`);
  } else {
    tips.push(`节奏不错：检测到 ${syllableCount} 个音节，和目标音节数一致`);
  }

  if (snrDb < 10) { score -= 6; tips.push(`环境有点吵（信噪比 ${snrDb} dB），换个安静的地方录会更准`); }
  if (expectedStress >= 0 && segments.length >= 2 && segments.length === expectedSyllables) {
    if (stressOk) tips.push(`重音位置正确（第 ${expectedStress + 1} 个音节）`);
    else { score -= 10; tips.push(`重音位置不太对：标准重音在第 ${expectedStress + 1} 个音节，你读得最重的是第 ${detectedStress + 1} 个`); }
  }
  if (segStats.length >= 2) {
    const avgDur = segStats.reduce((a, x) => a + x.duration, 0) / segStats.length;
    const minDur = Math.min(...segStats.map(x => x.duration));
    if (minDur < 0.06 || minDur < avgDur * 0.35) { score -= 6; tips.push('有音节读得太短，可能吞音了，每个音节都交代清楚'); }
  }
  if (pitches.length >= 4) {
    if (pitchVariation < 1.2) { score -= 8; tips.push('语调有点平，注意重读音节，让声音有起伏'); }
    else if (pitchVariation > 9) { score -= 4; tips.push('音调起伏有点大，读得自然一些'); }
    else tips.push('音调起伏自然');
  }
  if (pauses > 1) { score -= 6; tips.push('中间停顿有点多，尽量一口气连贯读完'); }

  score = Math.max(0, Math.min(100, Math.round(score)));
  const level = score >= 90 ? 'great' : score >= 70 ? 'good' : 'try';
  return {
    score, level, tips,
    segments: segments.map(s => ({ start: Math.round(s.start * 100) / 100, end: Math.round(s.end * 100) / 100 })),
    envelope,
    metrics: base.metrics,
  };
}

// ---------- 与标准发音做音素级声学对比（MFCC + DTW） ----------
const TARGET_SR = 16000;
const MFCC_FRAME = 400;
const MFCC_HOP = 160;
const MFCC_FFT = 512;

function resampleTo16k(samples, sr) {
  if (!samples || !samples.length) return new Float32Array(0);
  if (sr === TARGET_SR) return samples instanceof Float32Array ? samples : Float32Array.from(samples);
  const ratio = sr / TARGET_SR;
  const outLen = Math.floor(samples.length / ratio);
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const pos = i * ratio;
    const i0 = Math.floor(pos);
    const frac = pos - i0;
    const a = samples[i0] || 0;
    const b = samples[Math.min(i0 + 1, samples.length - 1)] || 0;
    out[i] = a * (1 - frac) + b * frac;
  }
  return out;
}

function fftInPlace(re, im) {
  const n = re.length;
  let j = 0;
  for (let i = 1; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; const t2 = im[i]; im[i] = im[j]; im[j] = t2; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len;
    const wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ur = re[i + k], ui = im[i + k];
        const vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci;
        const vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k] = ur + vr; im[i + k] = ui + vi;
        re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi;
        const ncr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr; cr = ncr;
      }
    }
  }
}

const MEL_BANDS = 24;
let _melBank = null;
function melFilterbank() {
  if (_melBank) return _melBank;
  const hzToMel = h => 2595 * Math.log10(1 + h / 700);
  const melToHz = m => 700 * (Math.pow(10, m / 2595) - 1);
  const lowMel = hzToMel(80), highMel = hzToMel(TARGET_SR / 2);
  const centers = [];
  for (let i = 0; i < MEL_BANDS + 2; i++) centers.push(melToHz(lowMel + (highMel - lowMel) * i / (MEL_BANDS + 1)));
  const bins = centers.map(hz => Math.min(MFCC_FFT / 2, Math.max(0, Math.round(hz / (TARGET_SR / MFCC_FFT)))));
  const filters = [];
  for (let m = 1; m <= MEL_BANDS; m++) {
    const left = bins[m - 1], center = bins[m], right = bins[m + 1];
    const w = new Float32Array(MFCC_FFT / 2 + 1);
    for (let k = left; k <= right; k++) {
      if (k >= 0 && k < w.length) {
        if (k <= center && center > left) w[k] = (k - left) / (center - left);
        else if (right > center) w[k] = (right - k) / (right - center);
      }
    }
    filters.push(w);
  }
  _melBank = filters;
  return filters;
}

// 提取归一化的 log-mel + 一阶差分帧序列（用于比较两段语音的音素序列是否接近）
export function mfccFrames(samples, sampleRate) {
  const pcm = resampleTo16k(samples, sampleRate);
  if (pcm.length < MFCC_FRAME) return [];
  const nFrames = Math.floor((pcm.length - MFCC_FRAME) / MFCC_HOP) + 1;
  const energies = new Array(nFrames);
  for (let f = 0; f < nFrames; f++) {
    let sum = 0;
    const off = f * MFCC_HOP;
    for (let i = 0; i < MFCC_FRAME; i++) { const v = pcm[off + i]; sum += v * v; }
    energies[f] = Math.sqrt(sum / MFCC_FRAME);
  }
  let eMax = 0;
  for (const e of energies) if (e > eMax) eMax = e;
  if (eMax < 0.003) return [];
  // 用帧能量低分位估计底噪，阈值抬高，避免环境噪声把静音段也算进语音
  const sortedE = energies.slice().sort((a, b) => a - b);
  const noiseE = sortedE[Math.floor(sortedE.length * 0.1)] || 0;
  const eTh = Math.max(0.003, eMax * 0.06, noiseE * 1.8);
  let first = -1, last = -1;
  for (let f = 0; f < nFrames; f++) { if (energies[f] >= eTh) { if (first < 0) first = f; last = f; } }
  if (first < 0 || last - first < 5) {
    // 连续语音没有明显静音段时退回更宽松的阈值
    const lowTh = Math.max(0.002, eMax * 0.04);
    first = -1; last = -1;
    for (let f = 0; f < nFrames; f++) { if (energies[f] >= lowTh) { if (first < 0) first = f; last = f; } }
  }
  if (first < 0) return [];
  first = Math.max(0, first - 2);
  last = Math.min(nFrames - 1, last + 2);
  const filters = melFilterbank();
  const hann = new Float32Array(MFCC_FRAME);
  for (let i = 0; i < MFCC_FRAME; i++) hann[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (MFCC_FRAME - 1));
  const raw = [];
  for (let f = first; f <= last; f++) {
    const off = f * MFCC_HOP;
    const re = new Float32Array(MFCC_FFT), im = new Float32Array(MFCC_FFT);
    let prev = 0;
    for (let i = 0; i < MFCC_FRAME; i++) {
      const x = pcm[off + i];
      const emph = x - 0.97 * prev;
      prev = x;
      re[i] = emph * hann[i];
    }
    fftInPlace(re, im);
    const power = new Float32Array(MFCC_FFT / 2 + 1);
    for (let k = 0; k < power.length; k++) power[k] = re[k] * re[k] + im[k] * im[k];
    const melLog = new Float32Array(MEL_BANDS);
    for (let m = 0; m < MEL_BANDS; m++) {
      let s = 0;
      const w = filters[m];
      for (let k = 0; k < power.length; k++) s += power[k] * w[k];
      melLog[m] = Math.log10(Math.max(s, 1e-10));
    }
    // 每帧减去各频带均值：抵消录音音量/底噪/麦克风频响带来的整体偏移，只保留频谱形状
    let frameMean = 0;
    for (let m = 0; m < MEL_BANDS; m++) frameMean += melLog[m];
    frameMean /= MEL_BANDS;
    for (let m = 0; m < MEL_BANDS; m++) melLog[m] -= frameMean;
    raw.push(melLog);
  }
  // 追加一阶差分（音素/音节之间的变化顺序），再做均值方差归一化抵消音色和音量差异
  const baseD = MEL_BANDS;
  const withDelta = raw.map((fr, i) => {
    const out = new Float32Array(baseD * 2);
    out.set(fr, 0);
    for (let k = 0; k < baseD; k++) {
      let sum = 0, wsum = 0;
      for (let d = -2; d <= 2; d++) {
        const j = Math.max(0, Math.min(raw.length - 1, i + d));
        const w = 3 - Math.abs(d);
        sum += raw[j][k] * w; wsum += w;
      }
      out[baseD + k] = sum / wsum - fr[k];
    }
    return out;
  });
  const D = baseD * 2;
  const means = new Float64Array(D), stds = new Float64Array(D);
  for (const fr of withDelta) for (let k = 0; k < D; k++) means[k] += fr[k];
  for (let k = 0; k < D; k++) means[k] /= withDelta.length;
  for (const fr of withDelta) for (let k = 0; k < D; k++) { const d = fr[k] - means[k]; stds[k] += d * d; }
  for (let k = 0; k < D; k++) stds[k] = Math.sqrt(stds[k] / withDelta.length) + 1e-4;
  for (const fr of withDelta) for (let k = 0; k < D; k++) fr[k] = Math.max(-5, Math.min(5, (fr[k] - means[k]) / stds[k]));
  return withDelta;
}

function dtwDistance(a, b) {
  const n = a.length, m = b.length, D = a[0].length;
  if (!n || !m) return Infinity;
  const band = Math.max(Math.abs(n - m) + 2, Math.ceil(Math.max(n, m) * 0.45));
  const cost = (i, j) => {
    let s = 0;
    for (let k = 0; k < D; k++) { const d = a[i][k] - b[j][k]; s += d * d; }
    return Math.sqrt(s / D);
  };
  let prev = new Float64Array(m + 1).fill(Infinity);
  let curr = new Float64Array(m + 1).fill(Infinity);
  prev[0] = 0;
  for (let i = 1; i <= n; i++) {
    curr.fill(Infinity);
    const j0 = Math.max(1, i - band), j1 = Math.min(m, i + band);
    for (let j = j0; j <= j1; j++) {
      let best = prev[j - 1];
      if (prev[j] < best) best = prev[j];
      if (curr[j - 1] < best) best = curr[j - 1];
      curr[j] = cost(i - 1, j - 1) + best;
    }
    const tmp = prev; prev = curr; curr = tmp;
  }
  return prev[m] / (n + m);
}

// 返回 0~100 的音素序列相似度；音频太短返回 null
export function comparePronAudio(userSamples, userRate, refSamples, refRate) {
  const a = mfccFrames(userSamples, userRate);
  const b = mfccFrames(refSamples, refRate);
  if (a.length < 6 || b.length < 6) return null;
  const dist = dtwDistance(a, b);
  // 声学对比只能作为参考：放宽映射区间，避免不同嗓音、口音或底噪把正确发音压到很低
  const sim = Math.round(100 * Math.max(0, Math.min(1, (0.76 - dist) / (0.76 - 0.22))));
  return { similarity: sim, distance: Math.round(dist * 1000) / 1000, userFrames: a.length, refFrames: b.length };
}
