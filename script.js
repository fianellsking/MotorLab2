const GEMINI_KEY = "";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_KEY}`;

// --- 1. ระบบเสียง (Fixed Toggle) ---
let audioCtx = null;
let osc = null;
let isAudioOn = false;

document.getElementById('sound-btn')?.addEventListener('click', function() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        gain.gain.value = 0.05;
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        audioCtx.suspend(); 
    }

    if (!isAudioOn) {
        audioCtx.resume();
        this.innerText = "🔈 ปิดเสียงมอเตอร์";
        isAudioOn = true;
    } else {
        audioCtx.suspend();
        this.innerText = "🔊 เปิดเสียงมอเตอร์";
        isAudioOn = false;
    }
});

// --- 2. Simulation Loop ---
// ... โค้ด API และเสียงเดิม ...

function updateSimulation() {
    const v = parseFloat(document.getElementById('v-slider')?.value || 0);
    const n = parseInt(document.getElementById('n-slider')?.value || 1);
    
    // อัปเดตตัวเลข UI
    if(document.getElementById('v-val')) document.getElementById('v-val').innerText = v.toFixed(1);
    if(document.getElementById('n-val')) document.getElementById('n-val').innerText = n;

    // คำนวณค่าทางฟิสิกส์ (จำลอง)
    const rpm = v * n * 50;
    const torque = (v * n * 0.015).toFixed(3);
    
    document.getElementById('rpm-txt').innerText = Math.floor(rpm);
    document.getElementById('tq-txt').innerText = torque;

    // ระบบ Overheat
    const alertBox = document.getElementById('overheat-alert');
    const simScreen = document.getElementById('sim-screen');
    if (v > 6) {
        alertBox.className = "alert-visible";
        simScreen.style.borderColor = "#ef4444";
        document.getElementById('coil-visual').setAttribute('stroke', '#ef4444');
    } else {
        alertBox.className = "alert-hidden";
        simScreen.style.borderColor = "#e2e8f0";
        document.getElementById('coil-visual').setAttribute('stroke', '#f59e0b');
    }

    // ปรับความหนาขดลวดตาม N
    document.getElementById('coil-visual').setAttribute('stroke-width', 2 + (n * 1.5));

    // ปรับความถี่เสียงตามความเร็ว (Pitch)
    if (isAudioOn && osc) {
        // ความเร็วสูงขึ้น เสียงจะแหลมขึ้น (ความถี่สูงขึ้น)
        const freq = 80 + (rpm / 10);
        osc.frequency.setTargetAtTime(freq, audioCtx.currentTime, 0.1);
    }
}

// ผูกฟังก์ชันกับ Slider
document.getElementById('v-slider')?.addEventListener('input', updateSimulation);
document.getElementById('n-slider')?.addEventListener('input', updateSimulation);

let angle = 0;
function animate() {
    const v = parseFloat(document.getElementById('v-slider')?.value || 0);
    const n = parseInt(document.getElementById('n-slider')?.value || 1);
    const rotor = document.getElementById('rotor-group');
    
    if (rotor && v > 0) {
        // ความเร็วการหมุนใน Animation
        angle += (v * n) / 10;
        rotor.setAttribute('transform', `rotate(${angle}, 200, 120)`);
    }
    requestAnimationFrame(animate);
}
animate();

// --- 3. Gemini Chatbot (Enter Key Fixed) ---
function toggleChat() { document.getElementById('chat-window').classList.toggle('active'); }

async function askAI() {
    const input = document.getElementById('chat-input');
    const logs = document.getElementById('chat-logs');
    if (!input.value.trim()) return;

    const userText = input.value;
    logs.innerHTML += `<div><b>คุณ:</b> ${userText}</div>`;
    input.value = "";

    try {
        const res = await fetch(API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ contents: [{ parts: [{ text: `คุณคือคนคอยแนะนำและตอบคำถามเกี่ยวกับฟิสิกส์และการทดลองเพศของคุณคือเพศชาย ตอบคำถามสั้นๆ และกระชับและจะตอบคำถามเฉพาะเนื้อหาในการเรียนรู้ในเว็บไซต์นี้ เช่น การทดลองมอเตอร์ไฟฟ้ากระแสตรง เนื้อหาเกี่ยวกับไฟฟ้า/แม่เหล็ก นอกเหนือจากนี้จะไม่ตอบและบอกให้ผู้ใช้ลองหาข้อมูลเพิ่มเติม: ${userText}` }] }] })
        });
        const data = await res.json();
        const reply = data.candidates[0].content.parts[0].text;
        logs.innerHTML += `<div style="color:blue;"><b>Gemini:</b> ${reply}</div>`;
    } catch (e) {
        logs.innerHTML += `<div style="color:red;">เชื่อมต่อ API ไม่สำเร็จ</div>`;
    }
    logs.scrollTop = logs.scrollHeight;
}

document.getElementById('chat-input')?.addEventListener('keypress', (e) => { if(e.key === 'Enter') askAI(); });

// --- 4. Quiz System ---
const questions = [
    { q: "มอเตอร์ไฟฟ้าเปลี่ยนพลังงานอะไรเป็นอะไร?", a: ["ไฟฟ้าเป็นกล", "กลเป็นไฟฟ้า", "เคมีเป็นไฟฟ้า"], correct: 0 },
    { q: "สูตรกฎของโอห์มคือข้อใด?", a: ["V=IR", "P=IV", "F=ma"], correct: 0 },
    { q: "ถ้าเพิ่มแรงดันไฟฟ้า มอเตอร์จะหมุนอย่างไร?", a: ["ช้าลง", "เร็วขึ้น", "เท่าเดิม"], correct: 1 },
    { q: "แรงที่ทำให้ขดลวดหมุนเรียกว่าอะไร?", a: ["แรงเสียดทาน", "แรงลอเรนซ์", "แรงโน้มถ่วง"], correct: 1 },
    { q: "ขั้วของแม่เหล็กที่เหมือนกันจะทำอย่างไรกัน?", a: ["ดูดกัน", "ผลักกัน", "ไม่เกิดอะไรขึ้น"], correct: 1 },
    { q: "ทิศทางของแรงหาได้จากกฎมือข้างใด?", a: ["ขวา", "ซ้าย", "ได้ทั้งสองข้าง"], correct: 1 },
    { q: "ส่วนประกอบใดทำหน้าที่เป็นแกนหมุน?", a: ["แม่เหล็ก", "ขดลวด", "ฐานไม้"], correct: 1 },
    { q: "หน่วยของแรงดันไฟฟ้าคืออะไร?", a: ["แอมแปร์", "โอห์ม", "โวลต์"], correct: 2 },
    { q: "ถ้าไม่มีสนามแม่เหล็ก มอเตอร์จะหมุนหรือไม่?", a: ["หมุน", "ไม่หมุน", "หมุนสลับทิศ"], correct: 1 },
    { q: "กระแสไฟฟ้าที่ไหลผ่านลวดส่งผลต่ออะไร?", a: ["ความเข้มสนามแม่เหล็ก", "ความแรงของแรงผลัก", "ถูกทุกข้อ"], correct: 2 }
];

const qContainer = document.getElementById('quiz-container');
if (qContainer) {
    questions.forEach((item, index) => {
        let html = `<div class="quiz-item"><p>${index + 1}. ${item.q}</p>`;
        item.a.forEach((ans, i) => {
            html += `<label><input type="radio" name="q${index}" value="${i}"> ${ans}</label><br>`;
        });
        html += `<div id="ans-${index}"></div></div>`;
        qContainer.innerHTML += html;
    });
    qContainer.innerHTML += `<button onclick="checkQuiz()" class="chat-btn" style="position:static;">ส่งคำตอบ</button>`;
}

function checkQuiz() {
    let score = 0;
    questions.forEach((item, index) => {
        const selected = document.querySelector(`input[name="q${index}"]:checked`);
        const feedback = document.getElementById(`ans-${index}`);
        if (selected && parseInt(selected.value) === item.correct) {
            score++;
            feedback.innerHTML = `<span class="correct">ถูกต้อง!</span>`;
        } else {
            feedback.innerHTML = `<span class="wrong">ผิด! เฉลย: ${item.a[item.correct]}</span>`;
        }
    });
    document.getElementById('result-box').style.display = 'block';
    document.getElementById('score-val').innerText = score;
    window.scrollTo(0, document.body.scrollHeight);
}

