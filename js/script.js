/* ===== QR GENERATOR ===== */
const qrcode = new QRCode("qrcode");

function makeCode() {
  const elText = document.getElementById("fullName");
  const elLRN = document.getElementById("studLRN");
  if (!elText.value || !elLRN.value) {
    alert("Input a text");
    elText.focus();
    return;
  }
  // Include both Name and LRN in QR data
  qrcode.makeCode(`Name=${encodeURIComponent(elText.value)}&LRN=${encodeURIComponent(elLRN.value)}`);
}

document.getElementById("generateBtn").addEventListener("click", makeCode);
document.getElementById("fullName").addEventListener("keydown", e => {
  if (e.key === "Enter") makeCode();
});

/* ===== QR SCANNER ===== */
const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const resultDiv = document.getElementById('result');
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const cameraSelect = document.getElementById('cameraSelect');
const fileInput = document.getElementById('fileInput');
const downloadBtn = document.getElementById('downloadBtn'); // New download button
const attendanceTableBody = document.querySelector('#attendanceTable tbody');

let stream = null;
let scanning = false;
let rafId = null;
let attendanceList = [];
// LRN -> timestamp(ms) of last accepted scan; used for the cooldown window
let lastScanTime = {};
const SCAN_COOLDOWN_MS = 3 * 60 * 1000; // 3 minutes

async function listCameras() {
  const devices = await navigator.mediaDevices.enumerateDevices();
  const videoDevices = devices.filter(d => d.kind === 'videoinput');
  cameraSelect.innerHTML = '';
  videoDevices.forEach((d, i) => {
    const opt = document.createElement('option');
    opt.value = d.deviceId;
    opt.text = d.label || `Camera ${i+1}`;
    cameraSelect.appendChild(opt);
  });
}

async function startCamera() {
  stopCamera();
  const deviceId = cameraSelect.value || undefined;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { deviceId: deviceId ? { exact: deviceId } : undefined, facingMode: 'environment' },
      audio: false
    });
    video.srcObject = stream;
    await video.play();
    scanning = true;
    startBtn.disabled = true;
    stopBtn.disabled = false;
    tick();
  } catch (err) {
    alert('Could not start camera: ' + err.message);
  }
}

function stopCamera() {
  scanning = false;
  startBtn.disabled = false;
  stopBtn.disabled = true;
  if (rafId) cancelAnimationFrame(rafId);
  if (stream) {
    stream.getTracks().forEach(t => t.stop());
    stream = null;
  }
  video.srcObject = null;
}

function handleCode(data) {
  resultDiv.textContent = data;
  addToAttendance(data);
}

function tick() {
  if (!scanning) return;
  if (video.readyState === video.HAVE_ENOUGH_DATA) {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'attemptBoth' });
    if (code) {
      handleCode(code.data);
    }
  }
  rafId = requestAnimationFrame(tick);
}

fileInput.addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;
  const img = new Image();
  img.onload = () => {
    canvas.width = img.width;
    canvas.height = img.height;
    ctx.drawImage(img, 0, 0);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'attemptBoth' });
    if (code) {
      handleCode(code.data);
    } else {
      resultDiv.textContent = 'No QR code found in image.';
    }
  };
  img.src = URL.createObjectURL(file);
});

let scanMode = 'IN'; // current scan mode: 'IN' or 'OUT'

const modeInBtn = document.getElementById('modeInBtn');
const modeOutBtn = document.getElementById('modeOutBtn');

function setMode(mode) {
  scanMode = mode;
  modeInBtn.classList.toggle('active', mode === 'IN');
  modeOutBtn.classList.toggle('active', mode === 'OUT');
}
modeInBtn.addEventListener('click', () => setMode('IN'));
modeOutBtn.addEventListener('click', () => setMode('OUT'));

const lastScanChip = document.getElementById('lastScan');

function showLastScan(text, type) {
  lastScanChip.textContent = text;
  lastScanChip.classList.remove('in', 'out');
  if (type === 'IN') lastScanChip.classList.add('in');
  else if (type === 'OUT') lastScanChip.classList.add('out');
}

function parseQR(data) {
  const student = {};
  data.split('&').forEach(part => {
    const [key, value] = part.split('=');
    student[key] = decodeURIComponent(value || '');
  });
  return student;
}

// Returns the recorded type ('IN'/'OUT') or null if ignored (cooldown/empty)
function addToAttendance(data) {
  const student = parseQR(data);
  const lrn = student.LRN;
  if (!lrn) return null;

  // Cooldown: ignore the same LRN within SCAN_COOLDOWN_MS
  const now = Date.now();
  if (lastScanTime[lrn] && now - lastScanTime[lrn] < SCAN_COOLDOWN_MS) {
    showLastScan(`${lrn} · ${student.Name || ''} already scanned (wait ${Math.ceil((SCAN_COOLDOWN_MS - (now - lastScanTime[lrn])) / 1000)}s)`, scanMode);
    return null;
  }

  // Record exactly the current toggle mode (IN or OUT), no auto-flip
  const type = scanMode;
  lastScanTime[lrn] = now;

  const record = {
    LRN: lrn,
    Name: student.Name || '',
    type,
    time: new Date().toLocaleTimeString()
  };
  attendanceList.push(record);

  const row = document.createElement('tr');
  row.innerHTML =
    `<td>${record.LRN}</td><td>${record.Name}</td>` +
    `<td class="type-${record.type.toLowerCase()}">${record.type}</td>` +
    `<td>${record.time}</td>`;
  attendanceTableBody.appendChild(row);

  showLastScan(`${record.LRN} · ${record.Name} · ${type} · ${record.time}`, type);

  return type;
}

// ===== Download Excel =====
downloadBtn.addEventListener('click', () => {
  if (attendanceList.length === 0) {
    alert("No attendance records to export.");
    return;
  }

  // Format data for Excel
  const dataForExcel = attendanceList.map(s => ({
    LRN: s.LRN,
    Name: s.Name,
    Type: s.type,
    Time: s.time
  }));

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(dataForExcel);
  XLSX.utils.book_append_sheet(wb, ws, "Attendance");

  XLSX.writeFile(wb, "attendance.xlsx");
});

startBtn.addEventListener('click', startCamera);
stopBtn.addEventListener('click', stopCamera);
cameraSelect.addEventListener('change', () => { if (stream) startCamera(); });

(async () => {
  if (navigator.mediaDevices) await listCameras();
})();
window.addEventListener('beforeunload', stopCamera);
