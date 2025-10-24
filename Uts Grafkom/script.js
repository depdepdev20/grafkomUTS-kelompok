// main.js - Versi Final dengan Komentar Penjelasan dan Bintang Jatuh

window.onload = main;

function main() {
    // =================================================================
    // SETUP DASAR WEBGL
    // =================================================================

    // Tes diagnostik untuk memastikan library gl-matrix dimuat
    if (typeof glMatrix === 'undefined') {
        alert("ERROR: Library gl-matrix tidak termuat. Pastikan file 'gl-matrix-min.js' ada di folder yang sama dengan index.html.");
        return;
    }

    const canvas = document.getElementById('glCanvas');
    const gl = canvas.getContext('webgl');
    if (!gl) { alert('WebGL tidak didukung.'); return; }

    // =================================================================
    // SHADER (Otak dari rendering 3D)
    // =================================================================

    // Vertex Shader: Mengatur posisi dan pencahayaan setiap titik (vertex)
    const vsSource = `
        attribute vec4 aVertexPosition;
        attribute vec3 a3VertexNormal; // Ganti nama menjadi a3VertexNormal
        
        uniform mat4 uProjectionMatrix;
        uniform mat4 uViewMatrix;
        uniform mat4 uModelMatrix;
        uniform mat4 uNormalMatrix;
        
        varying highp vec3 vLighting;

        void main(void) {
            gl_Position = uProjectionMatrix * uViewMatrix * uModelMatrix * aVertexPosition;
            
            // Kalkulasi Pencahayaan Sederhana
            highp vec3 ambientLight = vec3(0.4, 0.4, 0.4);
            highp vec3 directionalLightColor = vec3(0.5, 1, 1);
            highp vec3 directionalVector = normalize(vec3(0.2, 2, 0.5));

            highp vec4 transformedNormal = uNormalMatrix * vec4(a3VertexNormal, 1.0); // Gunakan a3VertexNormal
            highp float directional = max(dot(transformedNormal.xyz, directionalVector), 0.0);
            vLighting = ambientLight + (directionalLightColor * directional);
        }
    `;

    // Fragment Shader: Mengatur warna setiap pixel
    const fsSource = `
        precision mediump float;
        varying highp vec3 vLighting;
        uniform vec3 uColor;

        void main(void) {
            gl_FragColor = vec4(uColor * vLighting, 1.0);
        }
    `;

    // Menginisialisasi program shader dan mengambil lokasi variabelnya
    const programInfo = initShaderProgramAndGetLocations(gl, vsSource, fsSource);

    // =================================================================
    // MEMBUAT SEMUA BENTUK GEOMETRI DASAR
    // =================================================================
    const shapes = {
        ellipsoid: createBufferInfoFromShape(gl, createEllipsoidVertices()),
        cone: createBufferInfoFromShape(gl, createConeVertices()),
        cylinder: createBufferInfoFromShape(gl, createCylinderVertices()),
        paraboloid: createBufferInfoFromShape(gl, createParaboloidVertices()),
        dreadlock: createBufferInfoFromShape(gl, createBezierTubeVertices(
            [ [0,0,0], [0, 0.5, -0.5], [0, -0.5, -1.5], [0, 0, -2.0] ], 32, 12, 0.2
        )),
        tail: createBufferInfoFromShape(gl, createBezierTubeVertices(
            [ [0,0,0], [0.5,0.5,-1.5], [1.5,-0.5,-2.5], [2.5,0.5,-3.5] ], 32, 8, 0.1
        )),
        cube: createBufferInfoFromShape(gl, createCubeVertices()),
        parabolicCylinder: createBufferInfoFromShape(gl, createParabolicCylinderVertices()),
        hyperboloid: createBufferInfoFromShape(gl, createHyperboloidOneSheetVertices()),
        sphere: createBufferInfoFromShape(gl, createSphereVertices())
    };

    // =================================================================
    // VARIABEL UNTUK INTERAKSI DAN ANIMASI
    // =================================================================
    let modelRotationY = Math.PI / 2;
    let modelRotationX = 0;
    let isDragging = false;
    let lastMouseX = -1;
    let lastMouseY = -1;
    let then = 0;
    let time = 0; // Variabel waktu untuk animasi

    // Variabel untuk Bintang Jatuh
    const fallingStars = [];
    const NUM_FALLING_STARS = 5; // Jumlah bintang jatuh
    const starColor = [1.0, 1.0, 0.8]; // Warna bintang jatuh (kuning keputihan)

    function initFallingStars() {
        for (let i = 0; i < NUM_FALLING_STARS; i++) {
            resetFallingStar(i);
        }
    }

    function resetFallingStar(index) {
        // Posisi awal acak di "atas" langit
        const startX = (Math.random() - 0.5) * 50;
        const startY = 20 + Math.random() * 10;
        const startZ = -20 + (Math.random() - 0.5) * 60; // Lebih luas di Z
        
        // Posisi target acak di "bawah" langit
        const targetX = startX + (Math.random() - 0.5) * 15;
        const targetY = -10 - Math.random() * 5;
        const targetZ = startZ + (Math.random() - 0.5) * 20;

        fallingStars[index] = {
            position: glMatrix.vec3.fromValues(startX, startY, startZ),
            target: glMatrix.vec3.fromValues(targetX, targetY, targetZ),
            speed: 5 + Math.random() * 10, // Kecepatan acak
            life: 0, // Progres hidup bintang (0-1)
            delay: Math.random() * 5 // Penundaan agar tidak jatuh bersamaan
        };
    }

    // Inisialisasi semua bintang jatuh saat aplikasi dimulai
    initFallingStars();


    // =================================================================
    // FUNGSI RENDER (Loop Utama untuk Menggambar)
    // =================================================================
    function render(now) {
        now *= 0.001;
        const deltaTime = now - then;
        then = now;
        time += deltaTime; // Perbarui waktu untuk animasi di setiap frame
        
        // Atur ukuran canvas agar responsif
        gl.canvas.width = gl.canvas.clientWidth;
        gl.canvas.height = gl.canvas.clientHeight;
        gl.viewport(0, 0, gl.canvas.width, gl.canvas.clientHeight);

        // Bersihkan layar
        gl.clearColor(0.1, 0.1, 0.15, 1.0);
        gl.clearDepth(1.0);
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        // Setup Matriks Kamera (Proyeksi dan View)
        const projectionMatrix = glMatrix.mat4.create();
        glMatrix.mat4.perspective(projectionMatrix, 45 * Math.PI / 180, gl.canvas.clientWidth / gl.canvas.clientHeight, 0.1, 100.0);

        const viewMatrix = glMatrix.mat4.create();
        glMatrix.mat4.translate(viewMatrix, viewMatrix, [0.0, 0, -12]); 
        glMatrix.mat4.rotate(viewMatrix, viewMatrix, 0.1, [1, 0, 0]);

        // Kirim matriks kamera ke shader
        gl.useProgram(programInfo.program);
        gl.uniformMatrix4fv(programInfo.uniformLocations.projectionMatrix, false, projectionMatrix);
        gl.uniformMatrix4fv(programInfo.uniformLocations.viewMatrix, false, viewMatrix);

        // Setup Matriks Model (Rotasi berdasarkan interaksi mouse)
        const modelMatrix = glMatrix.mat4.create();
        glMatrix.mat4.rotate(modelMatrix, modelMatrix, modelRotationY, [0, 1, 0]);
        glMatrix.mat4.rotate(modelMatrix, modelMatrix, modelRotationX, [1, 0, 0]);
        
        // --- GAMBAR ENVIRONMENT (LATAR BELAKANG) ---
        const darkBlue = [0.02, 0.02, 0.08]; // Lebih gelap untuk milky way
        const groundGreen = [0.1, 0.2, 0.05];
        const milkyWayWhite = [0.9, 0.9, 0.8]; // Untuk bintang latar belakang (belum milky way beneran)

        // 1. Tanah
        let envModelMatrix = glMatrix.mat4.clone(modelMatrix);
        glMatrix.mat4.translate(envModelMatrix, envModelMatrix, [0, -3, 0]);
        glMatrix.mat4.scale(envModelMatrix, envModelMatrix, [100, 0.1, 100]);
        drawShape(gl, programInfo, shapes.cube, envModelMatrix, groundGreen);

        // 2. Langit Malam (Milky Way)
        envModelMatrix = glMatrix.mat4.clone(modelMatrix);
        glMatrix.mat4.translate(envModelMatrix, envModelMatrix, [0, 2, 0]); 
        glMatrix.mat4.scale(envModelMatrix, envModelMatrix, [100, 100, 100]); // Ukuran lebih besar agar Lucario di dalamnya
        drawShape(gl, programInfo, shapes.sphere, envModelMatrix, darkBlue); 

        // --- Tambahkan Bintang-bintang kecil di Latar Belakang (simulasi Milky Way) ---
        // Ini bukan Milky Way yang sebenarnya, hanya banyak titik bintang kecil
        const numBgStars = 200;
        const bgStarRadius = 0.05;
        const bgStarColor = [1.0, 1.0, 0.9]; // Bintang latar belakang
        for (let i = 0; i < numBgStars; i++) {
            const angleX = Math.random() * Math.PI;
            const angleY = Math.random() * 2 * Math.PI;
            const radius = 40 + Math.random() * 10; // Jauh di belakang
            
            const starX = radius * Math.sin(angleX) * Math.cos(angleY);
            const starY = radius * Math.cos(angleX);
            const starZ = radius * Math.sin(angleX) * Math.sin(angleY);

            let starModelMatrix = glMatrix.mat4.clone(modelMatrix);
            glMatrix.mat4.translate(starModelMatrix, starModelMatrix, [starX, starY, starZ]);
            glMatrix.mat4.scale(starModelMatrix, starModelMatrix, [bgStarRadius, bgStarRadius, bgStarRadius]);
            drawShape(gl, programInfo, shapes.sphere, starModelMatrix, bgStarColor);
        }

        // --- Update dan Gambar Bintang Jatuh ---
        for (let i = 0; i < NUM_FALLING_STARS; i++) {
            const star = fallingStars[i];
            
            // Terapkan delay
            if (time < star.delay) {
                // Jangan update, tapi bisa digambar di posisi awal jika mau
                continue; 
            }

            // Hitung vektor arah
            const direction = glMatrix.vec3.create();
            glMatrix.vec3.subtract(direction, star.target, star.position);
            const distance = glMatrix.vec3.length(direction);
            glMatrix.vec3.normalize(direction, direction);

            // Update posisi
            glMatrix.vec3.scaleAndAdd(star.position, star.position, direction, star.speed * deltaTime);
            
            // Gambar bintang jatuh
            let starModelMatrix = glMatrix.mat4.clone(modelMatrix);
            glMatrix.mat4.translate(starModelMatrix, starModelMatrix, star.position);
            glMatrix.mat4.scale(starModelMatrix, starModelMatrix, [0.08, 0.08, 0.08]); // Contoh skala yang lebih ekstrem
            glMatrix.mat4.rotate(starModelMatrix, starModelMatrix, Math.atan2(direction[1], direction[0]), [0, 0, 1]); // Orientasi ke arah jatuh
            glMatrix.mat4.rotate(starModelMatrix, starModelMatrix, Math.PI / 2, [1, 0, 0]); // Arahkan sumbu panjangnya
            drawShape(gl, programInfo, shapes.ellipsoid, starModelMatrix, starColor);

            // Jika bintang sudah melewati target atau terlalu jauh, reset
            if (glMatrix.vec3.distance(star.position, star.target) < 1.0 || star.position[1] < -20) {
                resetFallingStar(i);
            }

            
        }
        
        // --- GAMBAR KARAKTER UTAMA ---
        drawLucario(gl, programInfo, shapes, modelMatrix, time);
        
        // --- EVENT LISTENER UNTUK MOUSE DRAG ---
        canvas.addEventListener('mousedown', (event) => {
            isDragging = true;
            lastMouseX = event.clientX;
            lastMouseY = event.clientY;
        });

        canvas.addEventListener('mouseup', () => {
            isDragging = false;
        });

        canvas.addEventListener('mousemove', (event) => {
            if (!isDragging) return;
            const deltaX = event.clientX - lastMouseX;
            const deltaY = event.clientY - lastMouseY;
            modelRotationY += deltaX * 0.01;
            modelRotationX += deltaY * 0.01;
            lastMouseX = event.clientX;
            lastMouseY = event.clientY;
        });
        
        // Minta browser untuk menggambar frame berikutnya
        requestAnimationFrame(render);
    }
    // Mulai loop render
    requestAnimationFrame(render);
}

// =================================================================
// FUNGSI PERAKITAN LUCARIO (VERSI FINAL STABIL)
// =================================================================
function drawLucario(gl, programInfo, shapes, parentMatrix, time) {
    const matrixStack = [];
    let modelViewMatrix = glMatrix.mat4.clone(parentMatrix);
    const pushMatrix = () => matrixStack.push(glMatrix.mat4.clone(modelViewMatrix));
    const popMatrix = () => { if (matrixStack.length > 0) modelViewMatrix = matrixStack.pop(); };
    
    // Palet Warna
    const blue = [0.2, 0.4, 0.8];
    const cream = [0.9, 0.85, 0.7];
    const black = [0.1, 0.1, 0.1];
    const grey = [0.5, 0.5, 0.5];
    const red = [0.8, 0.1, 0.1];

    // ////////////////////////////////////////////////////////////////
    // HIERARKI MODEL LUCARIO
    // ////////////////////////////////////////////////////////////////

    // --- PINGGUL (TITIK PUSAT MODEL) ---
    pushMatrix();
    glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [0, -0.7, 0]);
    const rootMatrix = glMatrix.mat4.clone(modelViewMatrix); // Fondasi untuk kaki dan ekor
    
    pushMatrix();
    glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [1, 0.7,0.5]);
    glMatrix.mat4.rotate(modelViewMatrix, modelViewMatrix, Math.PI / 10, [1, 0, 0]);
    drawShape(gl, programInfo, shapes.hyperboloid, modelViewMatrix, black);
    popMatrix();

    // --- BADAN / TORSO ---
    glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [0, 0.7, 0]);
    const torsoMatrix = glMatrix.mat4.clone(modelViewMatrix); 

    pushMatrix();
    // --- ANIMASI PERNAPASAN (BARU) ---
    const breath = 1.0 + Math.sin(time * 2.5) * 0.03; // Membuat efek denyut/napas
    glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [0.45, 0.7 * breath, 0.35]); // Terapkan pada sumbu Y
    drawShape(gl, programInfo, shapes.ellipsoid, modelViewMatrix, cream);
    popMatrix();
    
    // --- DURI DADA ---
    pushMatrix();
    glMatrix.mat4.copy(modelViewMatrix, torsoMatrix);
    glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [0, 0.25, 0.5]);
    glMatrix.mat4.rotate(modelViewMatrix, modelViewMatrix, Math.PI / 2, [1, 0, 0]);
    glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [0.2, 0.4, 0.2]);
    drawShape(gl, programInfo, shapes.cone, modelViewMatrix, grey);
    popMatrix();

    // --- KEPALA ---
    pushMatrix();
    glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [0, 0.5, 0]); // Pindah dari torso ke posisi leher
    const headBaseMatrix = glMatrix.mat4.clone(modelViewMatrix); // Simpan posisi dasar kepala

    // // Leher
    pushMatrix();
    glMatrix.mat4.copy(modelViewMatrix, headBaseMatrix);
    glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [0, 0.2, 0]);
    glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [0.18, 0.18, 0.18]);
    drawShape(gl, programInfo, shapes.cylinder, modelViewMatrix, black);
    popMatrix();

    // Pindah ke atas leher untuk dasar sisa kepala
    const headTopBaseMatrix = glMatrix.mat4.clone(headBaseMatrix);
    glMatrix.mat4.translate(headTopBaseMatrix, headTopBaseMatrix, [0, 0.4, 0]);
    
    // // Kepala Utama
    pushMatrix();
    glMatrix.mat4.copy(modelViewMatrix, headTopBaseMatrix);
    glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [0.6, 0.5, 0.7]);
    drawShape(gl, programInfo, shapes.ellipsoid, modelViewMatrix, blue);
    popMatrix();
    
    // // Moncong Atas dan Rahang Bawah
    pushMatrix(); // Moncong
    glMatrix.mat4.copy(modelViewMatrix, headTopBaseMatrix);
    glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [0, -0.2, 1.4]);
    glMatrix.mat4.rotate(modelViewMatrix, modelViewMatrix, -Math.PI / 2.2, [1, 0, 0]); 
    glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [0.6, 1, 0.5]);
    drawShape(gl, programInfo, shapes.paraboloid, modelViewMatrix, black);
    popMatrix();
    pushMatrix(); // Rahang
    glMatrix.mat4.copy(modelViewMatrix, headTopBaseMatrix); 
    glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [0, -0.15, 0.3]); 
    glMatrix.mat4.rotate(modelViewMatrix, modelViewMatrix, -Math.PI / 2.1, [2, 0, 0]);
    glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [0.25, 1, 0.15]);
    drawShape(gl, programInfo, shapes.ellipsoid, modelViewMatrix, blue);
    popMatrix();

    // // Masker Atas (Area Mata)
    pushMatrix();
    glMatrix.mat4.copy(modelViewMatrix, headTopBaseMatrix);
    glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [0, 0.04, -0.025]);
    glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [0.25, 0.5, 0.8]);
    drawShape(gl, programInfo, shapes.ellipsoid, modelViewMatrix, black);
    popMatrix();

    // // Masker Samping (Pipi)
    pushMatrix();
    glMatrix.mat4.copy(modelViewMatrix, headTopBaseMatrix);
    glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [0, 0, -0.02]);
    glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [0.65, 0.25, 0.8]);
    drawShape(gl, programInfo, shapes.ellipsoid, modelViewMatrix, black);
    popMatrix();

    // // Mata dengan Animasi Berkedip
    let eyeScaleY = 1.0;
    const blinkCycle = time % 4; // Berkedip setiap 4 detik
    if (blinkCycle > 3.8) { eyeScaleY = 0.1; } // Tutup mata di 0.2 detik terakhir
    for (let i = 0; i < 2; i++) {
        const side = i === 0 ? 1 : -1;
        pushMatrix();
        glMatrix.mat4.copy(modelViewMatrix, headTopBaseMatrix);
        glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [0.275 * side, 0, 0.68]);
        glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [0.05, 0.1 * eyeScaleY, 0.05]);
        drawShape(gl, programInfo, shapes.sphere, modelViewMatrix, red);
        popMatrix();
    }
    
    // // Telinga Kanan dan Kiri
    for (let i = 0; i < 2; i++) {
        const side = i === 0 ? 1 : -1;
        pushMatrix();
        glMatrix.mat4.copy(modelViewMatrix, headTopBaseMatrix);
        glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [0.3 * side, 0.4, -0.05]);
        glMatrix.mat4.rotate(modelViewMatrix, modelViewMatrix, 0.5, [1, 0, 0]);
        glMatrix.mat4.rotate(modelViewMatrix, modelViewMatrix, -0.1 * side, [0, 0, 0]);
        glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [0.2, 0.8, 0.2]);
        drawShape(gl, programInfo, shapes.ellipsoid, modelViewMatrix, blue);
        popMatrix();
    }
    
    // // Duri Belakang (Dreadlock)
    for (let i = 0; i < 4; i++) {
        pushMatrix();
        glMatrix.mat4.copy(modelViewMatrix, headTopBaseMatrix);
        const side = (i < 2) ? -1 : 1;
        const offset = (i % 2) * 0.25;
        glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [(0.1 + offset) * side, 0.2, -0.45]);
        glMatrix.mat4.rotate(modelViewMatrix, modelViewMatrix, 0.8 * side, [0, 0, 1]);
        glMatrix.mat4.rotate(modelViewMatrix, modelViewMatrix, 0.5 * side, [0, 1, 0]);
        drawShape(gl, programInfo, shapes.dreadlock, modelViewMatrix, black);
        popMatrix();
    }
    popMatrix(); // Akhir dari blok kepala

    // --- LENGAN KANAN ---
    {
        const side = 1;
        pushMatrix();
        glMatrix.mat4.copy(modelViewMatrix, torsoMatrix);

        glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [0.35 * side, 0.3, 0]);

        // --- ANIMASI AYUNAN LENGAN (BARU) ---
        const armSwing = Math.sin(time * 2.5) * 0.1;
        glMatrix.mat4.rotate(modelViewMatrix, modelViewMatrix, armSwing, [1, 0, 0]); // Ayunan maju-mundur di sumbu X

        // --- ROTASI BAHU KANAN ---
        glMatrix.mat4.rotate(modelViewMatrix, modelViewMatrix,1, [0, 0, 2]); 
        glMatrix.mat4.rotate(modelViewMatrix, modelViewMatrix, 0.2 * side, [1, 0, 0]); 
        
       

        // // Lengan Atas
        glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [0, -0.4, 0]);
        pushMatrix();
        glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [0.2,1, 0.2]);
        drawShape(gl, programInfo, shapes.cylinder, modelViewMatrix, blue);
        popMatrix();

        // // Lengan Bawah
        glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [0, -0.1, 0.3]);
        glMatrix.mat4.rotate(modelViewMatrix, modelViewMatrix, 0.7, [1, 0, 0]);
        pushMatrix();
        glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [0.3, 1, 0.3]);
        drawShape(gl, programInfo, shapes.cylinder, modelViewMatrix, blue);
        popMatrix();
        
        // // Tangan dan Duri Tangan
        glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [0, 0.6, 0]);
        pushMatrix();
        glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [0.2, 0.15, 0.15]);
        drawShape(gl, programInfo, shapes.ellipsoid, modelViewMatrix, black);
        popMatrix();
        pushMatrix();
        glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [0, 0.05, 0.2]);
        glMatrix.mat4.rotate(modelViewMatrix, modelViewMatrix, Math.PI / 2, [1, 0, 0]);
        glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [0.1, 0.3, 0.1]);
        drawShape(gl, programInfo, shapes.cone, modelViewMatrix, grey);
        popMatrix();
        popMatrix();
    }

    // --- LENGAN KIRI ---
    {
        const side = -1;
        pushMatrix();
        glMatrix.mat4.copy(modelViewMatrix, torsoMatrix);
        
        glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [0.35 * side, 0.3, 0]);

        // --- ANIMASI AYUNAN LENGAN (BARU) ---
        const armSwing = Math.sin(time * 2.5) * 0.1;
        glMatrix.mat4.rotate(modelViewMatrix, modelViewMatrix, -armSwing, [1, 0, 0]); // Ayunan berlawanan arah

        // --- ROTASI BAHU KIRI ---
        glMatrix.mat4.rotate(modelViewMatrix, modelViewMatrix, -0.4, [0, 0, 1]); 
        glMatrix.mat4.rotate(modelViewMatrix, modelViewMatrix, 0.2 * side, [1, 0, 0]); 
      
        // // Lengan Atas
        glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [0, -0.4, 0]);
        pushMatrix();
        glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [0.2, 1, 0.2]);
        drawShape(gl, programInfo, shapes.cylinder, modelViewMatrix, blue);
        popMatrix();
        
        // // Lengan Bawah
        glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [0, -0.3, 0.4]);
        glMatrix.mat4.rotate(modelViewMatrix, modelViewMatrix, 1.2, [1, 0, 0]);
        pushMatrix();
        glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [0.3, 1, 0.3]);
        drawShape(gl, programInfo, shapes.cylinder, modelViewMatrix, blue);
        popMatrix();
        
        // // Tangan dan Duri Tangan
        glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [0, 0.6, 0]);
        pushMatrix();
        glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [0.2, 0.15, 0.15]);
        drawShape(gl, programInfo, shapes.ellipsoid, modelViewMatrix, black);
        popMatrix();
        pushMatrix();
        glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [0, 0.05, 0.2]);
        glMatrix.mat4.rotate(modelViewMatrix, modelViewMatrix, Math.PI / 2, [1, 0, 0]);
        glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [0.1, 0.3, 0.1]);
        drawShape(gl, programInfo, shapes.cone, modelViewMatrix, grey);
        popMatrix();
        popMatrix();
    }
    
    // --- KAKI KANAN ---
    {
        const side = 1;
        pushMatrix();
        glMatrix.mat4.copy(modelViewMatrix, rootMatrix); // Mulai dari pinggul
        
        // // Paha
        glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [-0.3 * side, -0.3, 0]);
        glMatrix.mat4.rotate(modelViewMatrix, modelViewMatrix, -0.4 * side, [0, 0, 1]);
        pushMatrix();
        glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [0.7,1, 0.7]);
        drawShape(gl, programInfo, shapes.cylinder, modelViewMatrix, blue);
        popMatrix();
        
        // // Betis
        glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [0, -0.5, -0.2]);
        glMatrix.mat4.rotate(modelViewMatrix, modelViewMatrix, 0.4, [1, 0, 0]);
        pushMatrix();
        glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [0.25, 0.7, 0.25]);
        drawShape(gl, programInfo, shapes.ellipsoid, modelViewMatrix, black);
        popMatrix();
        glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [0, -0.7, 0.2]);
        glMatrix.mat4.rotate(modelViewMatrix, modelViewMatrix, -0.4, [1, 0, 0]);
        pushMatrix();
        glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [0.2, 0.7, 0.2]);
        drawShape(gl, programInfo, shapes.cylinder, modelViewMatrix, black);
        popMatrix();
        
        // // Telapak Kaki
        glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [0, -0.5, 0.2]);
        glMatrix.mat4.rotate(modelViewMatrix, modelViewMatrix, 1, [1,0,0]);
        pushMatrix();
        glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [0.25, 0.1, 0.5]);
        drawShape(gl, programInfo, shapes.ellipsoid, modelViewMatrix, black);
        popMatrix();
        popMatrix();
    }

    // --- KAKI KIRI ---
    {
        const side = -1;
        pushMatrix();
        glMatrix.mat4.copy(modelViewMatrix, rootMatrix); // Mulai dari pinggul
        
        // // Paha
        glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [-0.25 * side, -0.3, 0]);
        glMatrix.mat4.rotate(modelViewMatrix, modelViewMatrix, -0.2 * side, [0, 0, 1]);
        pushMatrix();
        glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [0.7, 1, 0.7]);
        drawShape(gl, programInfo, shapes.cylinder, modelViewMatrix, blue);
        popMatrix();
        
        // // Betis
        glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [0, -0.5, -0.1]);
        glMatrix.mat4.rotate(modelViewMatrix, modelViewMatrix, 0.4, [1, 0, 0]);
        pushMatrix();
        glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [0.25, 0.7, 0.25]);
        drawShape(gl, programInfo, shapes.ellipsoid, modelViewMatrix, black);
        popMatrix();
        glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [0, -0.7, 0.1]);
        glMatrix.mat4.rotate(modelViewMatrix, modelViewMatrix, -0.4, [1, 0, 0]);
        pushMatrix();
        glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [0.2, 0.7, 0.2]);
        drawShape(gl, programInfo, shapes.cylinder, modelViewMatrix, black);
        popMatrix();
        
        // // Telapak Kaki
        glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [0, -0.5, 0.2]);
        glMatrix.mat4.rotate(modelViewMatrix, modelViewMatrix, 1, [1,0,0]);
        pushMatrix();
        glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [0.25, 0.08, 0.5]);
        drawShape(gl, programInfo, shapes.ellipsoid, modelViewMatrix, black);
        popMatrix();
        popMatrix();
    }

    // --- EKOR ---
    pushMatrix();
    glMatrix.mat4.copy(modelViewMatrix, rootMatrix);
    glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [0, 0.1, -0.2]); 
    glMatrix.mat4.rotate(modelViewMatrix, modelViewMatrix, Math.PI / 4, [1, 0, 0]); 

    // --- ANIMASI GERAKAN EKOR (BARU) ---
    const tailWag = Math.sin(time * 1.5) * 0.15;
    glMatrix.mat4.rotate(modelViewMatrix, modelViewMatrix, tailWag, [0, 1, 0]); // Gerakan kiri-kanan di sumbu Y

    const tailBaseMatrix = glMatrix.mat4.clone(modelViewMatrix);
    // ... sisa kode ekor tetap sama ...
    // // Badan Ekor
    pushMatrix();
    glMatrix.mat4.copy(modelViewMatrix, tailBaseMatrix);
    glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [0.7, 0.7, 0.7]);
    drawShape(gl, programInfo, shapes.tail, modelViewMatrix, blue);
    popMatrix();
    
    // // Ujung Ekor
    pushMatrix();
    glMatrix.mat4.copy(modelViewMatrix, tailBaseMatrix);
    glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [1.7, 0.35, -2.55]); 
    glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [0.2, 0.5, 0.2]); 
    glMatrix.mat4.rotate(modelViewMatrix, modelViewMatrix, -Math.PI / 2, [1, 0, 0]); 
    drawShape(gl, programInfo, shapes.cone, modelViewMatrix, blue);
    popMatrix();
    popMatrix();
    
    popMatrix(); // Akhir blok pinggul (root)
}

// =================================================================
// FUNGSI-FUNGSI HELPER (Untuk membuat bentuk dan menggambar)
// =================================================================

// Fungsi untuk menggambar satu bentuk (shape)
function drawShape(gl, programInfo, bufferInfo, modelMatrix, color) {
    gl.bindBuffer(gl.ARRAY_BUFFER, bufferInfo.position);
    gl.vertexAttribPointer(programInfo.attribLocations.vertexPosition, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(programInfo.attribLocations.vertexPosition);

    gl.bindBuffer(gl.ARRAY_BUFFER, bufferInfo.normal);
    gl.vertexAttribPointer(programInfo.attribLocations.vertexNormal, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(programInfo.attribLocations.vertexNormal);

    gl.uniformMatrix4fv(programInfo.uniformLocations.modelMatrix, false, modelMatrix);

    const normalMatrix = glMatrix.mat4.create();
    glMatrix.mat4.invert(normalMatrix, modelMatrix);
    glMatrix.mat4.transpose(normalMatrix, normalMatrix);
    gl.uniformMatrix4fv(programInfo.uniformLocations.normalMatrix, false, normalMatrix);

    gl.uniform3fv(programInfo.uniformLocations.uColor, color);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufferInfo.indices);
    gl.drawElements(gl.TRIANGLES, bufferInfo.vertexCount, gl.UNSIGNED_SHORT, 0);
}

// Fungsi untuk membuat buffer dari data vertices
function createBufferInfoFromShape(gl, shapeData) {
    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(shapeData.vertices), gl.STATIC_DRAW);

    const normalBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, normalBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(shapeData.normals), gl.STATIC_DRAW);

    const indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(shapeData.indices), gl.STATIC_DRAW);

    return {
        position: positionBuffer,
        normal: normalBuffer,
        indices: indexBuffer,
        vertexCount: shapeData.indices.length,
    };
}

// =================================================================
// FUNGSI-FUNGSI PEMBUAT BENTUK (Vertices Generator)
// =================================================================

// Membuat vertices untuk Ellipsoid
function createEllipsoidVertices(sx = 1, sy = 1, sz = 1, latBands = 30, longBands = 30) {
    const vertices = [], normals = [], indices = [];
    for (let latNumber = 0; latNumber <= latBands; latNumber++) {
        const theta = latNumber * Math.PI / latBands;
        const sinTheta = Math.sin(theta);
        const cosTheta = Math.cos(theta);
        for (let longNumber = 0; longNumber <= longBands; longNumber++) {
            const phi = longNumber * 2 * Math.PI / longBands;
            const sinPhi = Math.sin(phi);
            const cosPhi = Math.cos(phi);
            const x = cosPhi * sinTheta;
            const y = cosTheta;
            const z = sinPhi * sinTheta;
            vertices.push(sx * x, sy * y, sz * z);
            normals.push(x / sx, y / sy, z / sz);
        }
    }
    for (let latNumber = 0; latNumber < latBands; latNumber++) {
        for (let longNumber = 0; longNumber < longBands; longNumber++) {
            const first = (latNumber * (longBands + 1)) + longNumber;
            const second = first + longBands + 1;
            indices.push(first, second, first + 1, second, second + 1, first + 1);
        }
    }
    return { vertices, normals, indices };
}

// Membuat vertices untuk Silinder
function createCylinderVertices(radius = 0.5, height = 1, segments = 30) {
    const vertices = [], normals = [], indices = [];
    const halfHeight = height / 2;
    for (let i = 0; i <= segments; i++) {
        const angle = (i / segments) * 2 * Math.PI;
        const x = radius * Math.cos(angle);
        const z = radius * Math.sin(angle);
        const normal = glMatrix.vec3.normalize(glMatrix.vec3.create(), [x, 0, z]);
        
        vertices.push(x, halfHeight, z);
        normals.push(normal[0], normal[1], normal[2]);
        vertices.push(x, -halfHeight, z);
        normals.push(normal[0], normal[1], normal[2]);
    }
    for (let i = 0; i < segments; i++) {
        const p1 = i * 2, p2 = p1 + 1, p3 = (i + 1) * 2, p4 = p3 + 1;
        indices.push(p1, p3, p2, p3, p4, p2);
    }
    return { vertices, normals, indices };
}

// Membuat vertices untuk Kerucut (Cone)
function createConeVertices(radius = 0.5, height = 1, segments = 30) {
    const vertices = [], normals = [], indices = [];
    const halfHeight = height / 2;
    vertices.push(0, halfHeight, 0);
    normals.push(0, 1, 0); 
    
    for (let i = 0; i <= segments; i++) {
        const angle = (i / segments) * 2 * Math.PI;
        const x = radius * Math.cos(angle);
        const z = radius * Math.sin(angle);
        vertices.push(x, -halfHeight, z);
        normals.push(x/radius, 0, z/radius);
    }
    for (let i = 1; i <= segments; i++) {
        indices.push(0, i + 1, i);
    }
    return { vertices, normals, indices };
}

// Membuat vertices untuk Paraboloid
function createParaboloidVertices(a=0.5, b=0.5, height=1, segments=20) {
    const vertices = [], normals = [], indices = [];
    const uMax = Math.sqrt(height);
    for (let i = 0; i <= segments; i++) {
        const u = (i / segments) * uMax;
        for (let j = 0; j <= segments; j++) {
            const v = (j / segments) * 2 * Math.PI;
            const x = a * u * Math.cos(v);
            const y = u * u;
            const z = b * u * Math.sin(v);
            vertices.push(x, y, z);
            const normal = glMatrix.vec3.normalize(glMatrix.vec3.create(), [2 * x / (a*a), -1, 2 * z / (b*b)]);
            normals.push(...normal);
        }
    }
    for (let i = 0; i < segments; i++) {
        for (let j = 0; j < segments; j++) {
            const first = (i * (segments + 1)) + j;
            const second = first + segments + 1;
            indices.push(first, second, first + 1, second, second + 1, first + 1);
        }
    }
    return { vertices, normals, indices };
}

// Membuat vertices untuk Hyperboloid
function createHyperboloidOneSheetVertices(bottomRadius = 0.5, topRadius = 0.3, height = 1, segments = 30) {
    const vertices = [], normals = [], indices = [];
    const halfHeight = height / 2;
    for (let i = 0; i <= segments; i++) {
        const u = i / segments;
        const angle = u * 2 * Math.PI;
        for (let j = 0; j <= segments; j++) {
            const v = j / segments;
            const y = -halfHeight + height * v;
            const radius = bottomRadius + (topRadius - bottomRadius) * v;
            const x = radius * Math.cos(angle);
            const z = radius * Math.sin(angle);
            vertices.push(x, y, z);
            const normal = glMatrix.vec3.normalize([], [2 * x, 0, 2 * z]);
            normals.push(...normal);
        }
    }
    for (let i = 0; i < segments; i++) {
        for (let j = 0; j < segments; j++) {
            const first = (i * (segments + 1)) + j;
            const second = first + segments + 1;
            indices.push(first, second, first + 1, second, second + 1, first + 1);
        }
    }
    return { vertices, normals, indices };
}

// Membuat vertices untuk Kurva Bezier (Bentuk Pipa)
function getBezierPoint(t, p0, p1, p2, p3) {
    const c = (1 - t), c2 = c*c, c3 = c2*c;
    const t2 = t*t, t3 = t2*t;
    const x = c3*p0[0] + 3*c2*t*p1[0] + 3*c*t2*p2[0] + t3*p3[0];
    const y = c3*p0[1] + 3*c2*t*p1[1] + 3*c*t2*p2[1] + t3*p3[1];
    const z = c3*p0[2] + 3*c2*t*p1[2] + 3*c*t2*p2[2] + t3*p3[2];
    return glMatrix.vec3.fromValues(x, y, z);
}
function createBezierTubeVertices(controlPoints, segments, radialSegments, radius) {
    const vertices = [], normals = [], indices = [];
    const curvePoints = [];
    for(let i=0; i<=segments; i++) {
        curvePoints.push(getBezierPoint(i / segments, ...controlPoints));
    }
    for (let i = 0; i <= segments; i++) {
        const point = curvePoints[i];
        const tangent = glMatrix.vec3.create();
        if (i < segments) glMatrix.vec3.subtract(tangent, curvePoints[i+1], point);
        else glMatrix.vec3.subtract(tangent, point, curvePoints[i-1]);
        glMatrix.vec3.normalize(tangent, tangent);
        let up = glMatrix.vec3.fromValues(0, 1, 0);
        if(Math.abs(glMatrix.vec3.dot(tangent, up)) > 0.99) up = glMatrix.vec3.fromValues(1, 0, 0);
        const binormal = glMatrix.vec3.normalize(glMatrix.vec3.create(), glMatrix.vec3.cross(glMatrix.vec3.create(), tangent, up));
        const normal = glMatrix.vec3.normalize(glMatrix.vec3.create(), glMatrix.vec3.cross(glMatrix.vec3.create(), binormal, tangent));
        for (let j = 0; j <= radialSegments; j++) {
            const angle = (j / radialSegments) * 2 * Math.PI;
            const N_scaled = glMatrix.vec3.scale(glMatrix.vec3.create(), normal, Math.cos(angle) * radius);
            const B_scaled = glMatrix.vec3.scale(glMatrix.vec3.create(), binormal, Math.sin(angle) * radius);
            const vertexPos = glMatrix.vec3.add(glMatrix.vec3.create(), point, glMatrix.vec3.add(glMatrix.vec3.create(), N_scaled, B_scaled));
            vertices.push(...vertexPos);
            const vertexNormal = glMatrix.vec3.normalize(glMatrix.vec3.create(), glMatrix.vec3.subtract(glMatrix.vec3.create(), vertexPos, point));
            normals.push(...vertexNormal);
        }
    }
    for (let i = 0; i < segments; i++) {
        for (let j = 0; j < radialSegments; j++) {
            const first = (i * (radialSegments + 1)) + j;
            const second = first + radialSegments + 1;
            indices.push(first, second, first + 1, second, second + 1, first + 1);
        }
    }
    return { vertices, normals, indices };
}

// Membuat vertices untuk Kubus
function createCubeVertices(size = 1.0) {
    const half = size / 2.0;
    const vertices = [
        -half,-half,half, half,-half,half, half,half,half, -half,half,half,
        -half,-half,-half, -half,half,-half, half,half,-half, half,-half,-half,
        -half,half,-half, -half,half,half, half,half,half, half,half,-half,
        -half,-half,-half, half,-half,-half, half,-half,half, -half,-half,half,
        half,-half,-half, half,half,-half, half,half,half, half,-half,half,
        -half,-half,-half, -half,-half,half, -half,half,half, -half,half,-half,
    ];
    const normals = [
        0,0,1, 0,0,1, 0,0,1, 0,0,1,
        0,0,-1, 0,0,-1, 0,0,-1, 0,0,-1,
        0,1,0, 0,1,0, 0,1,0, 0,1,0,
        0,-1,0, 0,-1,0, 0,-1,0, 0,-1,0,
        1,0,0, 1,0,0, 1,0,0, 1,0,0,
        -1,0,0, -1,0,0, -1,0,0, -1,0,0,
    ];
    const indices = [
        0,1,2, 0,2,3, 4,5,6, 4,6,7, 8,9,10, 8,10,11,
        12,13,14, 12,14,15, 16,17,18, 16,18,19, 20,21,22, 20,22,23,
    ];
    return { vertices, normals, indices };
}

// Membuat vertices untuk Silinder Parabolik
function createParabolicCylinderVertices(width = 2, height = 1, length = 1, segments = 20) {
    const vertices = [], normals = [], indices = [];
    const halfLength = length / 2;
    const a = 4 * height / (width * width);
    for (let i = 0; i <= segments; i++) {
        const x = -width / 2 + (i / segments) * width;
        const y = a * x * x;
        const normal = glMatrix.vec3.normalize([], [2 * a * x, -1, 0]);
        vertices.push(x, y, halfLength, x, y, -halfLength);
        normals.push(...normal, ...normal);
    }
    for (let i = 0; i < segments; i++) {
        const p1=i*2, p2=p1+1, p3=(i+1)*2, p4=p3+1;
        indices.push(p1,p3,p2, p3,p4,p2);
    }
    return { vertices, normals, indices };
}

// Membuat vertices untuk Bola (Sphere)
function createSphereVertices(radius = 1, latBands = 30, longBands = 30) {
    const vertices = [], normals = [], indices = [];
    for (let latNumber = 0; latNumber <= latBands; latNumber++) {
        const theta = latNumber * Math.PI / latBands;
        const sinTheta = Math.sin(theta);
        const cosTheta = Math.cos(theta);
        for (let longNumber = 0; longNumber <= longBands; longNumber++) {
            const phi = longNumber * 2 * Math.PI / longBands;
            const sinPhi = Math.sin(phi);
            const cosPhi = Math.cos(phi);
            const x = radius * cosPhi * sinTheta;
            const y = radius * cosTheta;
            const z = radius * sinPhi * sinTheta;
            vertices.push(x, y, z);
            const normal = glMatrix.vec3.normalize([], [x, y, z]);
            normals.push(...normal);
        }
    }
    for (let latNumber = 0; latNumber < latBands; latNumber++) {
        for (let longNumber = 0; longNumber < longBands; longNumber++) {
            const first = (latNumber * (longBands + 1)) + longNumber;
            const second = first + longBands + 1;
            indices.push(first, second, first + 1, second, second + 1, first + 1);
        }
    }
    return { vertices, normals, indices };
}

// =================================================================
// FUNGSI-FUNGSI INISIALISASI SHADER
// =================================================================
function initShaderProgramAndGetLocations(gl, vsSource, fsSource) {
    const shaderProgram = initShaderProgram(gl, vsSource, fsSource);
    return {
        program: shaderProgram,
        attribLocations: {
            vertexPosition: gl.getAttribLocation(shaderProgram, 'aVertexPosition'),
            vertexNormal: gl.getAttribLocation(shaderProgram, 'a3VertexNormal'), // Perbarui nama di sini
        },
        uniformLocations: {
            projectionMatrix: gl.getUniformLocation(shaderProgram, 'uProjectionMatrix'),
            viewMatrix: gl.getUniformLocation(shaderProgram, 'uViewMatrix'),
            modelMatrix: gl.getUniformLocation(shaderProgram, 'uModelMatrix'),
            normalMatrix: gl.getUniformLocation(shaderProgram, 'uNormalMatrix'),
            uColor: gl.getUniformLocation(shaderProgram, 'uColor'),
        },
    };
}

function initShaderProgram(gl, vsSource, fsSource) {
    const vertexShader = loadShader(gl, gl.VERTEX_SHADER, vsSource);
    const fragmentShader = loadShader(gl, gl.FRAGMENT_SHADER, fsSource);
    const shaderProgram = gl.createProgram();
    gl.attachShader(shaderProgram, vertexShader);
    gl.attachShader(shaderProgram, fragmentShader);
    gl.linkProgram(shaderProgram);
    if (!gl.getProgramParameter(shaderProgram, gl.LINK_STATUS)) {
        console.error('Gagal me-link program shader:', gl.getProgramInfoLog(shaderProgram));
        return null;
    }
    return shaderProgram;
}

function loadShader(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error('Gagal meng-kompilasi shader:', gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
    }
    return shader;
}