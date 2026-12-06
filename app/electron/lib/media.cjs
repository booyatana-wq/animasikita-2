// ffprobe summary and EBU R128 loudness of a rendered film.
const { spawn } = require('child_process');

function run(cmd, args) {
  return new Promise(resolve => {
    let out = '', err = '';
    const p = spawn(cmd, args, { windowsHide: true });
    p.stdout.on('data', d => out += d); p.stderr.on('data', d => err += d);
    p.on('error', e => resolve({ code: -1, out, err: String(e.message) }));
    p.on('close', code => resolve({ code, out, err }));
  });
}

// ffprobe -print_format json → {duration, sizeMB, video: {codec, width, height, fps}, audio: {codec, sampleRate, channels}}
function parseProbe(json) {
  const j = typeof json === 'string' ? JSON.parse(json) : json;
  const v = (j.streams || []).find(s => s.codec_type === 'video'), a = (j.streams || []).find(s => s.codec_type === 'audio');
  const fps = v && v.r_frame_rate ? (([n, d]) => (d ? n / d : n))(v.r_frame_rate.split('/').map(Number)) : null;
  return {
    duration: j.format ? parseFloat(j.format.duration) : null,
    sizeMB: j.format && j.format.size ? Math.round(j.format.size / 1048576 * 10) / 10 : null,
    video: v ? { codec: v.codec_name, width: v.width, height: v.height, fps: fps ? Math.round(fps * 100) / 100 : null } : null,
    audio: a ? { codec: a.codec_name, sampleRate: Number(a.sample_rate), channels: a.channels } : null,
  };
}

// the Summary block of ffmpeg's ebur128 filter → {integrated (LUFS), lra (LU), truePeak (dBFS)}
function parseLoudness(stderr) {
  const sum = stderr.lastIndexOf('Summary:'), s = sum >= 0 ? stderr.slice(sum) : stderr;
  const num = re => { const m = s.match(re); return m ? parseFloat(m[1]) : null; };
  return { integrated: num(/I:\s*(-?[\d.]+)\s*LUFS/), lra: num(/LRA:\s*(-?[\d.]+)\s*LU/), truePeak: num(/Peak:\s*(-?[\d.]+)\s*dBFS/) };
}

async function mediaReport(mp4) {
  const pr = await run('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', mp4]);
  const probe = pr.code === 0 ? parseProbe(pr.out) : { error: (pr.err || 'ffprobe failed').trim().slice(0, 300) };
  const lr = await run('ffmpeg', ['-nostats', '-hide_banner', '-i', mp4, '-af', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-']);
  const loudness = lr.code === 0 ? parseLoudness(lr.err) : { error: 'ffmpeg failed' };
  return { probe, loudness };
}

module.exports = { parseProbe, parseLoudness, mediaReport };
