// main.js
import { MyObject, generateEllipsoid,generateTriangle,generateLimb, generateEllipticCone,generateEllipticParaboloid,generateTeardrop,generateHalfEllipsoid} from "./MyObject.js";

function main() {
    var CANVAS = document.getElementById("mycanvas");
    CANVAS.width = window.innerWidth;
    CANVAS.height = window.innerHeight;

    var GL = CANVAS.getContext("webgl", { antialias: true });
    if (!GL) return alert("WebGL not supported");

    // -------- Shaders --------
    var shader_vertex_source = `
        attribute vec3 position;
        attribute vec3 color;
        uniform mat4 Pmatrix, Vmatrix, Mmatrix;
        varying vec3 vColor;
        void main(void) {
            gl_Position = Pmatrix * Vmatrix * Mmatrix * vec4(position, 1.);
            vColor = color;
        }`;

    var shader_fragment_source = `
        precision mediump float;
        varying vec3 vColor;
        void main(void) {
            gl_FragColor = vec4(vColor, 1.);
        }`;

    function compile_shader(source, type) {
        var shader = GL.createShader(type);
        GL.shaderSource(shader, source);
        GL.compileShader(shader);
        if (!GL.getShaderParameter(shader, GL.COMPILE_STATUS))
            console.error("Shader compile error:", GL.getShaderInfoLog(shader));
        return shader;
    }

    var vs = compile_shader(shader_vertex_source, GL.VERTEX_SHADER);
    var fs = compile_shader(shader_fragment_source, GL.FRAGMENT_SHADER);
    var SHADER_PROGRAM = GL.createProgram();
    GL.attachShader(SHADER_PROGRAM, vs);
    GL.attachShader(SHADER_PROGRAM, fs);
    GL.linkProgram(SHADER_PROGRAM);
    GL.useProgram(SHADER_PROGRAM);

    var _position = GL.getAttribLocation(SHADER_PROGRAM, "position");
    var _color = GL.getAttribLocation(SHADER_PROGRAM, "color");
    GL.enableVertexAttribArray(_position);
    GL.enableVertexAttribArray(_color);

    var _Pmatrix = GL.getUniformLocation(SHADER_PROGRAM, "Pmatrix");
    var _Vmatrix = GL.getUniformLocation(SHADER_PROGRAM, "Vmatrix");
    var _Mmatrix = GL.getUniformLocation(SHADER_PROGRAM, "Mmatrix");

    // -------- Projection / View --------
    var PROJMATRIX = LIBS.get_projection(40, CANVAS.width / CANVAS.height, 1, 100);
    var VIEWMATRIX = LIBS.get_I4();
    LIBS.translateZ(VIEWMATRIX, -15);

    GL.uniformMatrix4fv(_Pmatrix, false, PROJMATRIX);
    GL.uniformMatrix4fv(_Vmatrix, false, VIEWMATRIX);

    // -------- Objects --------
    // Rounder, smoother, less tall
    // Perfect round blue ball
    let headShape = generateEllipsoid(1.05, 1.05, 1.05, 80, 80, [0.2, 0.4, 1.0]);
        let earShape  = generateEllipticCone(0.35, 0.35, 0.6, 60, 60, [0.2, 0.4, 1.0]);

        let head = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, headShape.vertices, headShape.faces);
        let earL = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, earShape.vertices, earShape.faces);
        let earR = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, earShape.vertices, earShape.faces);
    // -------- Mask (two flat ellipsoids) --------
let maskLeftShape  = generateHalfEllipsoid(0.7, 0.60, 0.18, 40, 40, [0, 0, 0]);
let maskRightShape = generateHalfEllipsoid(0.7, 0.60, 0.18, 40, 40, [0, 0, 0]);

    let maskLeft = new MyObject(
        GL, SHADER_PROGRAM, _position, _color, _Mmatrix,
        maskLeftShape.vertices, maskLeftShape.faces
    );
    let maskRight = new MyObject(
        GL, SHADER_PROGRAM, _position, _color, _Mmatrix,
        maskRightShape.vertices, maskRightShape.faces
    );

    // -------- Dog nozzle --------
    let nozzleShape = generateEllipticParaboloid(0.4, 0.4, 1.2, 60, 60, [0.2, 0.4, 1.0]);
    let nozzle = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, nozzleShape.vertices, nozzleShape.faces);

    // Move and orient the nozzle
    LIBS.translateZ(nozzle.POSITION_MATRIX, 2); // in front of face
    LIBS.translateY(nozzle.POSITION_MATRIX, -0.2);
    LIBS.rotateX(nozzle.POSITION_MATRIX, Math.PI); // open end outward
    ///------------

    // --- Black cap on top of nozzle ---

    let capShape = generateEllipticParaboloid(0.4, 0.2, 1.2, 60, 60, [0, 0, 0]);
    let cap = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, capShape.vertices, capShape.faces);

    // Move and orient the nozzle
    LIBS.translateZ(cap.POSITION_MATRIX, 1.8); // in front of face
    LIBS.translateY(cap.POSITION_MATRIX, -0.05);
    LIBS.rotateX(cap.POSITION_MATRIX, Math.PI); // open end outward
    LIBS.rotateX(cap.POSITION_MATRIX, Math.PI / 12); // ~15° toward you

let noseShape = generateTriangle(0.3, [0, 0, 0]);
let nose = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, noseShape.vertices, noseShape.faces);
LIBS.translateZ(nose.POSITION_MATRIX, 0.11);
LIBS.translateY(nose.POSITION_MATRIX, -0.15);
LIBS.rotateX(nose.POSITION_MATRIX, -Math.PI);
LIBS.rotateZ(nose.POSITION_MATRIX, Math.PI);
LIBS.rotateX(nose.POSITION_MATRIX, -Math.PI / 3); // tilt away (~22.5°)

nozzle.childs.push(nose);





    ///------------
let tearShape = generateTeardrop(0.4, 0.5, 1.0, 40, 40, [0, 0, 0]);
    let tear = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, tearShape.vertices, tearShape.faces);
    LIBS.translateX(tear.POSITION_MATRIX, -1.32);
    LIBS.translateZ(tear.POSITION_MATRIX, 0);
    LIBS.translateY(tear.POSITION_MATRIX, -0.5);
    LIBS.rotateX(tear.POSITION_MATRIX, Math.PI / 2);
    LIBS.rotateX(tear.POSITION_MATRIX, Math.PI);
    // LIBS.rotateZ(tear.POSITION_MATRIX, Math.PI / 8); // 22.5° clockwise
    LIBS.rotateZ(tear.POSITION_MATRIX, -Math.PI / 6); // 22.5° anti-clockwise


    let tearShapeR = generateTeardrop(0.4, 0.5, 1.0, 40, 40, [0, 0, 0]);
    let tearR = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, tearShape.vertices, tearShapeR.faces);
    LIBS.translateX(tearR.POSITION_MATRIX, 1.32);
    LIBS.translateZ(tearR.POSITION_MATRIX, 0);
    LIBS.translateY(tearR.POSITION_MATRIX, -0.5);
    LIBS.rotateX(tearR.POSITION_MATRIX, Math.PI / 2);
    LIBS.rotateX(tearR.POSITION_MATRIX, Math.PI);
    LIBS.rotateZ(tearR.POSITION_MATRIX, Math.PI / 6); // 22.5° clockwise



    head.childs.push(tear);
    head.childs.push(tearR);


    // Left eye
    let eyeLeftShape = generateHalfEllipsoid(0.4, 0.33, 0.20, 40, 40, [1, 1, 1]);
    let eyeLeft = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, eyeLeftShape.vertices, eyeLeftShape.faces);

    // Right eye
    let eyeRightShape = generateHalfEllipsoid(0.4, 0.33, 0.20, 40, 40, [1, 1, 1]);
    let eyeRight = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, eyeRightShape.vertices, eyeRightShape.faces);
    // --- Left eye position ---
    LIBS.translateX(eyeLeft.POSITION_MATRIX, -0.35);
    LIBS.translateY(eyeLeft.POSITION_MATRIX, 0.25);
    LIBS.translateZ(eyeLeft.POSITION_MATRIX, 1.05);
    LIBS.rotateZ(eyeLeft.POSITION_MATRIX, Math.PI / 10); // 22.5° clockwise


    // Rotate so the flat part faces inward
    LIBS.rotateX(eyeLeft.POSITION_MATRIX, Math.PI);

    // --- Right eye position ---
    LIBS.translateX(eyeRight.POSITION_MATRIX, 0.35);
    LIBS.translateY(eyeRight.POSITION_MATRIX, 0.25);
    LIBS.translateZ(eyeRight.POSITION_MATRIX, 1.05);
    LIBS.rotateX(eyeRight.POSITION_MATRIX, Math.PI);
    LIBS.rotateZ(eyeRight.POSITION_MATRIX, Math.PI / 10); // 22.5° clockwise

    head.childs.push(eyeLeft);
    head.childs.push(eyeRight);

// --- Pupils (red + black center) ---
// Left eye pupil (red)
let pupilLeftShape = generateEllipsoid(0.12, 0.16, 0.08, 40, 40, [1, 0, 0]); // red
let pupilLeft = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, pupilLeftShape.vertices, pupilLeftShape.faces);

// Black center
let pupilCenterLeftShape = generateEllipsoid(0.06, 0.11, 0.05, 40, 40, [0, 0, 0]); // black
let pupilCenterLeft = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, pupilCenterLeftShape.vertices, pupilCenterLeftShape.faces);

// --- Right pupil (red + black center) ---
let pupilRightShape = generateEllipsoid(0.12, 0.16, 0.08, 40, 40, [1, 0, 0]); // red
let pupilRight = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, pupilRightShape.vertices, pupilRightShape.faces);

let pupilCenterRightShape = generateEllipsoid(0.06, 0.11, 0.05, 40, 40, [0, 0, 0]); // black
let pupilCenterRight = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, pupilCenterRightShape.vertices, pupilCenterRightShape.faces);

// --- Positioning pupils slightly forward on eyeballs ---
LIBS.translateX(pupilLeft.POSITION_MATRIX, -0.50);
LIBS.translateY(pupilLeft.POSITION_MATRIX, 0.16);
LIBS.translateZ(pupilLeft.POSITION_MATRIX, 1.20); // Slightly more forward than white eye

LIBS.translateX(pupilCenterLeft.POSITION_MATRIX, -0.50);
LIBS.translateY(pupilCenterLeft.POSITION_MATRIX, 0.16);
LIBS.translateZ(pupilCenterLeft.POSITION_MATRIX, 1.25); // Even more forward

LIBS.translateX(pupilRight.POSITION_MATRIX, 0.55);
LIBS.translateY(pupilRight.POSITION_MATRIX, 0.16);
LIBS.translateZ(pupilRight.POSITION_MATRIX, 1.20);

LIBS.translateX(pupilCenterRight.POSITION_MATRIX, 0.55);
LIBS.translateY(pupilCenterRight.POSITION_MATRIX,  0.16);
LIBS.translateZ(pupilCenterRight.POSITION_MATRIX, 1.25);
head.childs.push(pupilLeft);
head.childs.push(pupilCenterLeft);
head.childs.push(pupilRight);
head.childs.push(pupilCenterRight);



    //MATRIX POSITION CHANINGES 
    // --- Position mask halves so they “hug” the face ---
    LIBS.translateX(maskLeft.POSITION_MATRIX, -0.42);
    LIBS.translateZ(maskLeft.POSITION_MATRIX, 0.95);
    LIBS.translateY(maskLeft.POSITION_MATRIX, 0.35);

    LIBS.rotateX(maskLeft.POSITION_MATRIX, Math.PI);

    LIBS.rotateY(maskLeft.POSITION_MATRIX, -0.7);
    LIBS.rotateZ(maskLeft.POSITION_MATRIX, 0.05);
    LIBS.rotateZ(maskLeft.POSITION_MATRIX, -Math.PI / 8); // 22.5° clockwise

    LIBS.translateX(maskRight.POSITION_MATRIX, 0.42);
    LIBS.translateZ(maskRight.POSITION_MATRIX, 0.95);
    LIBS.translateY(maskRight.POSITION_MATRIX, 0.35);
    
    LIBS.rotateX(maskRight.POSITION_MATRIX, Math.PI);

    LIBS.rotateY(maskRight.POSITION_MATRIX,0.6);
    LIBS.rotateZ(maskRight.POSITION_MATRIX, -0.05);
    LIBS.rotateZ(maskRight.POSITION_MATRIX, Math.PI / 8); // 22.5° clockwise

    // -------- Position ears --------

    LIBS.translateY(earL.POSITION_MATRIX, 0.7);
    LIBS.translateX(earL.POSITION_MATRIX, -0.5);
    LIBS.translateZ(earL.POSITION_MATRIX, -0,5);

    LIBS.rotateX(earL.POSITION_MATRIX, -Math.PI / 2);


    // Right ear
    LIBS.translateY(earR.POSITION_MATRIX, 0.7);
    LIBS.translateX(earR.POSITION_MATRIX, 0.5);
    LIBS.translateZ(earR.POSITION_MATRIX, -0,5);

    LIBS.rotateX(earR.POSITION_MATRIX, -Math.PI / 2);



            // -------- Body (Teardrop Shape) --------
            
            let bodyShape = generateTeardrop(0.8, 1.2, 0.8, 80, 80, [0.2, 0.4, 1.0]); // wider & taller
            let body = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, bodyShape.vertices, bodyShape.faces);

            // --- Position body below head ---
            LIBS.translateY(body.POSITION_MATRIX, -2.0); // move down relative to head
            LIBS.rotateX(body.POSITION_MATRIX, Math.PI); // flip orientation (wider part up)

            // Attach to head hierarchy
            head.childs.push(body);



            // -------- Riolu Legs (small rounded spheres) --------
    // -------- Riolu Legs (using ellipsoids) --------
    let legShape = generateEllipsoid(0.7, 0.7, 0.8, 40, 40, [0.2, 0.4, 1.0]); // small, rounded, same color

    let leftLeg = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, legShape.vertices, legShape.faces);
    let rightLeg = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, legShape.vertices, legShape.faces);

    // --- Position the legs under the body ---
    LIBS.translateY(leftLeg.POSITION_MATRIX, 1.0);   // lower under body
    LIBS.translateX(leftLeg.POSITION_MATRIX, -0.5);   // shift left

    LIBS.translateY(rightLeg.POSITION_MATRIX, 1.0);
    LIBS.translateX(rightLeg.POSITION_MATRIX, 0.5);

    // --- Attach them to the body ---
    body.childs.push(leftLeg);
    body.childs.push(rightLeg);

        // -------- Riolu Upper Legs --------
        let upperLegShape = generateLimb(0.25, 0.25, 0.25, 0.35, 0.8, 40, 40, [0, 0, 0]); // slim top, thicker bottom
        let leftUpperLeg = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, upperLegShape.vertices, upperLegShape.faces);
        let rightUpperLeg = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, upperLegShape.vertices, upperLegShape.faces);

        // position and rotate
        LIBS.translateY(leftUpperLeg.POSITION_MATRIX, 0.7);
        LIBS.translateX(leftUpperLeg.POSITION_MATRIX, 0);
        LIBS.rotateX(leftUpperLeg.POSITION_MATRIX, Math.PI / 2); // slight forward angle

        LIBS.translateY(rightUpperLeg.POSITION_MATRIX, 0.7);
        LIBS.translateX(rightUpperLeg.POSITION_MATRIX, 0);
        LIBS.rotateX(rightUpperLeg.POSITION_MATRIX, Math.PI / 2);

        // attach upper legs to body
        leftLeg.childs.push(leftUpperLeg);
        rightLeg.childs.push(rightUpperLeg);


            // -------- Riolu Mid  Legs (connector ) --------
            let leftMidLeg = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, upperLegShape.vertices, upperLegShape.faces);
            let rightMidLeg = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, upperLegShape.vertices, upperLegShape.faces);

            // position and rotate
            LIBS.translateY(leftMidLeg.POSITION_MATRIX, 1.3);
            LIBS.translateX(leftMidLeg.POSITION_MATRIX, 0);
            LIBS.translateZ(leftMidLeg.POSITION_MATRIX, 0.2);

            LIBS.rotateX(leftMidLeg.POSITION_MATRIX, -Math.PI / 3); // bend backward slightly

            LIBS.translateY(rightMidLeg.POSITION_MATRIX, 1.3);
            LIBS.translateX(rightMidLeg.POSITION_MATRIX, 0);
            LIBS.translateZ(rightMidLeg.POSITION_MATRIX, 0.2);
            LIBS.rotateX(rightMidLeg.POSITION_MATRIX, -Math.PI / 3);

            // attach upper legs to body
            leftLeg.childs.push(leftMidLeg);
            rightLeg.childs.push(rightMidLeg);

                // -------- Riolu Lower Legs --------
                let lowerLegShape = generateLimb(0.4, 0.25, 0.4, 0.25, 1.4, 40, 40, [0, 0, 0]);
                let leftLowerLeg = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, lowerLegShape.vertices, lowerLegShape.faces);
                let rightLowerLeg = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, lowerLegShape.vertices, lowerLegShape.faces);

                // position below upper legs
                LIBS.translateY(leftLowerLeg.POSITION_MATRIX, 2.0);
                LIBS.translateX(leftLowerLeg.POSITION_MATRIX, 0);
                LIBS.translateZ(leftLowerLeg.POSITION_MATRIX, 0.2);

                LIBS.rotateX(leftLowerLeg.POSITION_MATRIX, Math.PI / 2.8);

                LIBS.translateY(rightLowerLeg.POSITION_MATRIX,2.0);
                LIBS.translateX(rightLowerLeg.POSITION_MATRIX, 0);
                LIBS.translateZ(rightLowerLeg.POSITION_MATRIX, 0.2);

                LIBS.rotateX(rightLowerLeg.POSITION_MATRIX, Math.PI / 2.8);

                // attach to body as well (can be attached to upper legs if you prefer)
                leftLeg.childs.push(leftLowerLeg);
                rightLeg.childs.push(rightLowerLeg);
                        
                        ///TOES
                       /// -------- Toes (round ellipsoids for Riolu paws) --------
                        let toeColor = [1, 1, 1];
                        let toeShape = generateEllipsoid(0.25, 0.18, 0.15, 40, 40, toeColor); // shorter, rounder toes

                        // --- Left Foot (three toes + central pad) ---
                        let toeL1 = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, toeShape.vertices, toeShape.faces);
                        let toeL2 = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, toeShape.vertices, toeShape.faces);
                        let toeL3 = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, toeShape.vertices, toeShape.faces);

                        // Slightly smaller ellipsoid as central palm pad
                        let toePalmShape = generateEllipsoid(0.18, 0.14, 0.12, 40, 40, toeColor);
                        let toePalm = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, toePalmShape.vertices, toePalmShape.faces);


                        // --- Position toes relative to leg ---
                        LIBS.translateX(toeL1.POSITION_MATRIX, -0.25);
                        LIBS.translateZ(toeL1.POSITION_MATRIX, -0.25);
                        LIBS.translateY(toeL1.POSITION_MATRIX, 2.25);


                        // LIBS.translateY(toeL2.POSITION_MATRIX, 2.1);
                        // LIBS.translateX(toeL2.POSITION_MATRIX, 0);
                        // LIBS.translateZ(toeL2.POSITION_MATRIX, -0.4);

                        // LIBS.translateY(toeL3.POSITION_MATRIX, 2.1);
                        // LIBS.translateX(toeL3.POSITION_MATRIX, 0.25);
                        // LIBS.translateZ(toeL3.POSITION_MATRIX, -0.35);

                        // // Central palm
                        // LIBS.translateY(toePalm.POSITION_MATRIX, 1.9);
                        // LIBS.translateZ(toePalm.POSITION_MATRIX, -0.25);

                        // // Central palm
                        // LIBS.translateY(toePalm.POSITION_MATRIX, 1.9);
                        // LIBS.translateZ(toePalm.POSITION_MATRIX, 0.45);

                        // // Slight downward rotation for natural foot angle
                        // for (let t of [toeL1, toeL2, toeL3, toePalm]) {
                        //     LIBS.rotateX(t.POSITION_MATRIX, -Math.PI / 8);
                        // }

                        // --- Attach to left leg (not lower leg) ---
                        leftLeg.childs.push(toeL1);

                        // // --- Mirror for right foot ---
                        // let toeR1 = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, toeShape.vertices, toeShape.faces);
                        // let toeR2 = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, toeShape.vertices, toeShape.faces);
                        // let toeR3 = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, toeShape.vertices, toeShape.faces);
                        // let toePalmR = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, toePalmShape.vertices, toePalmShape.faces);

                        // LIBS.translateY(toeR1.POSITION_MATRIX, 2.1);
                        // LIBS.translateX(toeR1.POSITION_MATRIX, -0.25);
                        // LIBS.translateZ(toeR1.POSITION_MATRIX, 0.55);

                        // LIBS.translateY(toeR2.POSITION_MATRIX, 2.1);
                        // LIBS.translateX(toeR2.POSITION_MATRIX, 0);
                        // LIBS.translateZ(toeR2.POSITION_MATRIX, 0.6);

                        // LIBS.translateY(toeR3.POSITION_MATRIX, 2.1);
                        // LIBS.translateX(toeR3.POSITION_MATRIX, 0.25);
                        // LIBS.translateZ(toeR3.POSITION_MATRIX, 0.55);

                        // LIBS.translateY(toePalmR.POSITION_MATRIX, 1.9);
                        // LIBS.translateZ(toePalmR.POSITION_MATRIX, 0.45);

                        // for (let t of [toeR1, toeR2, toeR3, toePalmR]) {
                        //     LIBS.rotateX(t.POSITION_MATRIX, -Math.PI / 8);
                        // }

                        // // Attach to right leg
                        // rightLeg.childs.push(toeR1, toeR2, toeR3, toePalmR);




    //HIERARCHY 101
    // Attach to head
    head.childs.push(maskLeft);
    head.childs.push(maskRight);
    // Hierarchy: head -> ears
    head.childs.push(earL);
    head.childs.push(earR);

    head.childs.push(nozzle);
    head.childs.push(cap);
    // -------- Setup --------
    head.setup();







// // -------- View Controls (Static Viewing) --------
// GL.enable(GL.DEPTH_TEST);
// GL.clearColor(0.5, 0.5, 0.5, 1);

// // Helper to draw from a fixed matrix
// function renderFixedView(M) {
//     GL.viewport(0, 0, CANVAS.width, CANVAS.height);
//     GL.clear(GL.COLOR_BUFFER_BIT | GL.DEPTH_BUFFER_BIT);
//     // --- CAMERA / PROJECTION SETUP ---
//     let PROJ_MATRIX = LIBS.get_projection(40, CANVAS.width / CANVAS.height, 1, 100);
//     let VIEW_MATRIX = LIBS.get_I4();
//     LIBS.translateZ(VIEW_MATRIX, -18);     // move camera back a bit

//     GL.uniformMatrix4fv(_Pmatrix, false, PROJ_MATRIX);
//     GL.uniformMatrix4fv(_Vmatrix, false, VIEW_MATRIX);

//     head.render(M);
// }

// // Switch between preset camera angles
// function viewModel(view) {
//     let M = LIBS.get_I4();
//     switch (view) {
//         case "front":
//             break; // default orientation
//         case "side":
//             LIBS.rotateY(M, Math.PI / 2);
//             break;
//         case "back":
//             LIBS.rotateY(M, Math.PI);
//             break;
//         case "top":
//             LIBS.rotateX(M, -Math.PI / 2);
//             break;
//         case "bottom":
//             LIBS.rotateX(M, Math.PI / 2);
//             break;
//         case "quarter":
//             LIBS.rotateY(M, Math.PI / 4);
//             LIBS.rotateX(M, -Math.PI / 8);
//             break;
//     }
//     renderFixedView(M);
// }

// // Render default view
// viewModel("front");

// // Keyboard shortcuts for easy testing
// window.addEventListener("keydown", (e) => {
//     if (e.key === "1") viewModel("front");
//     if (e.key === "2") viewModel("side");
//     if (e.key === "3") viewModel("top");
//     if (e.key === "4") viewModel("quarter");
// });

    // -------- Animate --------
    var THETA = 0;
    GL.enable(GL.DEPTH_TEST);
    GL.clearColor(0.5, 0.5, 0.5, 1);

    function animate() {
        GL.viewport(0, 0, CANVAS.width, CANVAS.height);
        GL.clear(GL.COLOR_BUFFER_BIT | GL.DEPTH_BUFFER_BIT);

        let M = LIBS.get_I4();
        LIBS.rotateY(M, THETA);
        THETA += 0.005;

        head.render(M);

        requestAnimationFrame(animate);
    }

    animate();
}

window.addEventListener("load", main);
