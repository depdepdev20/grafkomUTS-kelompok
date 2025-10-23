// main.js
import { MyObject, generateEllipsoid,generateRectangularPrism,generateLimb, generateEllipticCone,generateEllipticParaboloid,generateTeardrop,generateHalfEllipsoid} from "./MyObject.js";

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
    LIBS.translateZ(VIEWMATRIX, -35);

    GL.uniformMatrix4fv(_Pmatrix, false, PROJMATRIX);
    GL.uniformMatrix4fv(_Vmatrix, false, VIEWMATRIX);

    //THE  OBJECTS THE OBJECTS THE OBJECTSDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD

        // PARENT-------- Body (Teardrop Shape) --------//////////////////////////////////////////////////////////////
        
        let bodyShape = generateTeardrop(0.75, 0.75, 2.3, 80, 80, [0.2, 0.4, 1.0]);
        let body = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, bodyShape.vertices, bodyShape.faces);

        LIBS.rotateY(body.POSITION_MATRIX, -Math.PI / 12);// final

        
        LIBS.rotateY(body.POSITION_MATRIX, Math.PI/2);
        LIBS.rotateZ(body.POSITION_MATRIX, Math.PI/2);
        
                // LIBS.translateZ(body.POSITION_MATRIX, 5.0); // move down relative to head


        body.setup();
        
            //////////////////////////////////////////////////////////////////////////////////////////////////////////
            //////directions : Z: up down  Y:left right X : front back
            // CHILDS1-------- HEAD --------//////////////////////////////////////////////////////////////
            let headShape = generateEllipsoid(1.5, 1.5, 1.5, 80, 80, [0.2, 0.4, 1.0]);
            let head = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, headShape.vertices, headShape.faces);
                
            LIBS.translateZ(head.POSITION_MATRIX,2 );

            body.childs.push(head);
            //////////////////////////////////////////////////////////////////////////////////////////////////////////
                    // HEAD-CHILD1-------- EARS  (L) --------//////////////////////////////////////////////////////////////
                    let earLshape = generateTeardrop(0.6, 0.6, 1.5, 40, 40, [0, 0, 0]);
                    let earL = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, earLshape.vertices, earLshape.faces);
                    // LIBS.translateX(tear.POSITION_MATRIX, -1.32);
                    LIBS.translateY(earL.POSITION_MATRIX,1.8 );
                    LIBS.translateZ(earL.POSITION_MATRIX,-0.9 );

                    LIBS.rotateX(earL.POSITION_MATRIX, Math.PI / 8);// Z by clock rotation

                    head.childs.push(earL);
                    //////////////////////////////////////////////////////////////////////////////////////////////////////////
                    // HEAD-CHILD2-------- EARS (R  --------//////////////////////////////////////////////////////////////
                    let earR = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, earLshape.vertices, earLshape.faces);
                    // LIBS.translateX(tear.POSITION_MATRIX, -1.32);
                    LIBS.translateY(earR.POSITION_MATRIX,-1.8 );
                    LIBS.translateZ(earR.POSITION_MATRIX,-0.9 );

                    LIBS.rotateX(earR.POSITION_MATRIX, -Math.PI / 8);// Z by clock rotation

                    head.childs.push(earR);
                    //////////////////////////////////////////////////////////////////////////////////////////////////////////
                    // HEAD-CHILD3-------- MASKLEFT --------//////////////////////////////////////////////////////////////
                    let maskLeftShape  = generateHalfEllipsoid(0.2, 1.05, 1.05, 40, 40, [0, 0, 0]);
                    let maskLeft = new MyObject(
                        GL, SHADER_PROGRAM, _position, _color, _Mmatrix,
                        maskLeftShape.vertices, maskLeftShape.faces
                    );
                    
                    LIBS.translateX(maskLeft.POSITION_MATRIX,-1.4 );//frontback
                    LIBS.translateZ(maskLeft.POSITION_MATRIX,0.2 );//updwon
                    LIBS.translateY(maskLeft.POSITION_MATRIX,0.5);
                    
                    LIBS.rotateX(maskLeft.POSITION_MATRIX, -Math.PI /2.5 );// Z by clock rotation

                    head.childs.push(maskLeft);
                    //////////////////////////////////////////////////////////////
                    // HEAD-CHILD4-------- MASKRIGHT --------//////////////////////////////////////////////////////////////
                    let maskRight = new MyObject(
                        GL, SHADER_PROGRAM, _position, _color, _Mmatrix,
                        maskLeftShape.vertices, maskLeftShape.faces
                    );
                    
                    LIBS.translateX(maskRight.POSITION_MATRIX,-1.4 );
                    LIBS.translateZ(maskRight.POSITION_MATRIX,0.2 );
                    LIBS.translateY(maskRight.POSITION_MATRIX,-0.5);
                    
                    LIBS.rotateX(maskRight.POSITION_MATRIX, Math.PI /2.5 );
                    LIBS.rotateX(maskRight.POSITION_MATRIX, Math.PI  );

                    head.childs.push(maskRight);
                    //////////////////////////////////////////////////////////////
                    // HEAD-CHILD5-------- HORN (L) --------//////////////////////////////////////////////////////////////
                    let hornShape  = generateEllipticCone(0.55, 0.55, 0.8, 60, 60, [0.2, 0.4, 1.0]);
                    let hornL = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, hornShape.vertices, hornShape.faces);
                    
                    LIBS.translateZ(hornL.POSITION_MATRIX,1.1 );
                    LIBS.translateY(hornL.POSITION_MATRIX,0.8 );

                    LIBS.rotateX(hornL.POSITION_MATRIX, -Math.PI/10  );

                    head.childs.push(hornL);
                    //////////////////////////////////////////////////////////////
                    // HEAD-CHILD6-------- HORN (R) --------//////////////////////////////////////////////////////////////
                    let hornR = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, hornShape.vertices, hornShape.faces);
                    
                    LIBS.translateZ(hornR.POSITION_MATRIX,1.1 );
                    LIBS.translateY(hornR.POSITION_MATRIX,-0.8 );

                    LIBS.rotateX(hornR.POSITION_MATRIX, Math.PI/10  );

                    head.childs.push(hornR);

                    //////////////////////////////////////////////////////////////
                    // HEAD-CHILD7-------- EYES(LEFT) --------//////////////////////////////////////////////////////////////
                    let eyeLeftShape = generateHalfEllipsoid(0.15, 0.55, 0.5, 40, 40, [1, 1, 1]);
                    let eyeLeft = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, eyeLeftShape.vertices, eyeLeftShape.faces);
                    
                    LIBS.translateZ(eyeLeft.POSITION_MATRIX,0.1 );
                    LIBS.translateY(eyeLeft.POSITION_MATRIX,0.7 );
                    LIBS.translateX(eyeLeft.POSITION_MATRIX,-1.5 );

                    LIBS.rotateX(eyeLeft.POSITION_MATRIX, Math.PI/2  );
                    LIBS.rotateX(eyeLeft.POSITION_MATRIX, Math.PI );
                    LIBS.rotateX(eyeLeft.POSITION_MATRIX, Math.PI/6  );
                    
                    head.childs.push(eyeLeft);
                    //////////////////////////////////////////////////////////////
                    // HEAD-CHILD8-------- EYES(RIGHT) --------//////////////////////////////////////////////////////////////
                    let eyeRight = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, eyeLeftShape.vertices, eyeLeftShape.faces);
                    
                    LIBS.translateZ(eyeRight.POSITION_MATRIX,0.1 );
                    LIBS.translateY(eyeRight.POSITION_MATRIX,-0.7 );
                    LIBS.translateX(eyeRight.POSITION_MATRIX,-1.5 );

                    LIBS.rotateX(eyeRight.POSITION_MATRIX, Math.PI/2  );
                    LIBS.rotateX(eyeRight.POSITION_MATRIX, Math.PI );
                    LIBS.rotateX(eyeRight.POSITION_MATRIX, -Math.PI/6  );
                    
                    head.childs.push(eyeRight);          
                    // HEAD-CHILD9-------- IRIS(LEFT) --------//////////////////////////////////////////////////////////////
                    let irisShape = generateEllipsoid(0.12, 0.21, 0.30, 40, 40, [1, 0, 0]); // red
                    let irisLeft = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, irisShape.vertices, irisShape.faces);
                    

                      
                    LIBS.translateZ(irisLeft.POSITION_MATRIX,-0.1 );
                    LIBS.translateY(irisLeft.POSITION_MATRIX,0.7);
                    LIBS.translateX(irisLeft.POSITION_MATRIX,-1.6 );

                    head.childs.push(irisLeft);  
                    // HEAD-CHILD10-------- PUPIL(LEFT) --------//////////////////////////////////////////////////////////////
                    let pupilLeftShape = generateEllipsoid(0.12, 0.16, 0.25, 40, 40, [0, 0, 0]); // red
                    let pupilLeft = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, pupilLeftShape.vertices, pupilLeftShape.faces);
                      
                    LIBS.translateZ(pupilLeft.POSITION_MATRIX,-0.1 );
                    LIBS.translateY(pupilLeft.POSITION_MATRIX,0.7);
                    LIBS.translateX(pupilLeft.POSITION_MATRIX,-1.62 );

                    head.childs.push(pupilLeft);  
                    ////// MIRROR 9,10-------- IRIS(RIGHT) --------//////////////////////////////////////////////////////////////
                        let irisRight = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, irisShape.vertices, irisShape.faces);
                        

                        
                        LIBS.translateZ(irisRight.POSITION_MATRIX,-0.1 );
                        LIBS.translateY(irisRight.POSITION_MATRIX,-0.7);
                        LIBS.translateX(irisRight.POSITION_MATRIX,-1.6 );

                        head.childs.push(irisRight);  
                        // HEAD-CHILD11-------- PUPIL(LEFT) --------//////////////////////////////////////////////////////////////
                        let pupilRight = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, pupilLeftShape.vertices, pupilLeftShape.faces);
                        
                        LIBS.translateZ(pupilRight.POSITION_MATRIX,-0.1 );
                        LIBS.translateY(pupilRight.POSITION_MATRIX,-0.7);
                        LIBS.translateX(pupilRight.POSITION_MATRIX,-1.62 );

                        head.childs.push(pupilRight);  
                    ///////////////////////////////////////////////
                    // HEAD-CHILD12--------NOZZLE(BLUE)  --------//////////////////////////////////////////////////////////////
                    let nozzleShape = generateEllipticParaboloid(0.6, 0.8, 1.6, 60, 60, [0.2, 0.4, 1.0]);
                    let nozzle = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, nozzleShape.vertices, nozzleShape.faces);
                    
                    LIBS.translateZ(nozzle.POSITION_MATRIX,-0.6 );
                    LIBS.translateX(nozzle.POSITION_MATRIX,-2.5 );
                    LIBS.translateY(nozzle.POSITION_MATRIX,0 );


                    LIBS.rotateY(nozzle.POSITION_MATRIX, Math.PI/2 );

                    head.childs.push(nozzle);
                    // HEAD-CHILD13--------NOZZLE(BLACK)  --------//////////////////////////////////////////////////////////////
                    let nozzleShapeB = generateEllipticParaboloid(0.6, 0.8, 1.6, 60, 60, [0, 0,0]);
                    let nozzleB = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, nozzleShapeB.vertices, nozzleShapeB.faces);
                    
                    LIBS.translateZ(nozzleB.POSITION_MATRIX,-0.595 );
                    LIBS.translateX(nozzleB.POSITION_MATRIX,-2.5 );
                    LIBS.translateY(nozzleB.POSITION_MATRIX,0 );


                    LIBS.rotateY(nozzleB.POSITION_MATRIX, Math.PI/2 );
                    
                    head.childs.push(nozzleB);  
                    // HEAD-CHILD14--------NOSE  --------//////////////////////////////////////////////////////////////
                    let noseShape = generateEllipticParaboloid(0.30, 0.35, 0.422, 60, 60, [0, 0,0]);
                    let nose = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, noseShape.vertices, noseShape.faces);
                   
                    LIBS.translateZ(nose.POSITION_MATRIX,-0.695 );
                    LIBS.translateX(nose.POSITION_MATRIX,-2.6 );
                    LIBS.translateY(nose.POSITION_MATRIX,0 );
                    
                   LIBS.rotateY(nose.POSITION_MATRIX, Math.PI/2 );

                    head.childs.push(nose);  
            //////////////////////////////////////////////////////////////////////////////////////////////////////////
            //////directions : Z: up down  Y:left right X : front back
            // CHILDS2-------- ARM (L) --------//////////////////////////////////////////////////////////////
            let armShape = generateTeardrop(0.4, 0.6, 1.8, 40, 40, [0.2, 0.4, 1.0]);
            let arm = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, armShape.vertices, armShape.faces);
            // LIBS.translateX(tear.POSITION_MATRIX, -1.32);
            LIBS.translateZ(arm.POSITION_MATRIX,-0.2 );
            LIBS.translateY(arm.POSITION_MATRIX,2 );
            
            LIBS.rotateX(arm.POSITION_MATRIX,Math.PI/2 );
            LIBS.rotateY(arm.POSITION_MATRIX,Math.PI/2 );// rotating so the fingers go to the side !

            LIBS.rotateX(arm.POSITION_MATRIX,-Math.PI/6 );//makes it tilt

            body.childs.push(arm);
                    //////////////////////////////////////////////////////////////////////////////////////////////////////////
                    // ARMCHILD-------- FINGERS --------//////////////////////////////////////////////////////////////
                
                    let fingerShape = generateEllipsoid(0.4, 0.4, 0.4, 80, 80, [0.2, 0.4, 1.0]);
                    
                    let finger2 = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, fingerShape.vertices, fingerShape.faces);
                    LIBS.translateZ(finger2.POSITION_MATRIX,-0.85 );
                    LIBS.translateY(finger2.POSITION_MATRIX,0.45 );
                    arm.childs.push(finger2);
                    
                    let finger3 = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, fingerShape.vertices, fingerShape.faces);
                    LIBS.translateZ(finger3.POSITION_MATRIX,-0.85 );
                    LIBS.translateY(finger3.POSITION_MATRIX,-0.45 );
                    arm.childs.push(finger3);
                    //////////////////////////////////////////////////////////////////////////////////////////////////////////
                    // ARMCHILD-------- ARM SIDE (L) --------//////////////////////////////////////////////////////////////
                    let armSideShape = generateEllipsoid(0.2, 0.6, 0.6, 80, 80, [1, 1,1]);
                    let armSide = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, armSideShape.vertices, armSideShape.faces);
                    LIBS.translateZ(armSide.POSITION_MATRIX,-0 );
                    LIBS.translateX(armSide.POSITION_MATRIX,-0.3 );
                    arm.childs.push(armSide);
            // CHILDS3-------- ARM (R) --------//////////////////////////////////////////////////////////////
            let armR = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, armShape.vertices, armShape.faces);
            // LIBS.translateX(tear.POSITION_MATRIX, -1.32);
            LIBS.translateZ(armR.POSITION_MATRIX,-0.2 );
            LIBS.translateY(armR.POSITION_MATRIX,-2.0 );
            
            LIBS.rotateX(armR.POSITION_MATRIX,Math.PI/2 );
            LIBS.rotateY(armR.POSITION_MATRIX,Math.PI/2 );// rotating so the fingers go to the side !
            
            LIBS.rotateX(armR.POSITION_MATRIX,Math.PI/6 );//makes it tilt


            body.childs.push(armR);
                    //////////////////////////////////////////////////////////////////////////////////////////////////////////
                    // ARMCHILDR-------- FINGERS (R)--------//////////////////////////////////////////////////////////////

                    let finger2R = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, fingerShape.vertices, fingerShape.faces);
                    LIBS.translateZ(finger2R.POSITION_MATRIX,0.95 );
                    LIBS.translateY(finger2R.POSITION_MATRIX,0.3 );
                    armR.childs.push(finger2R);
                    
                    let finger3R = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, fingerShape.vertices, fingerShape.faces);
                    LIBS.translateZ(finger3R.POSITION_MATRIX,0.95 );
                    LIBS.translateY(finger3R.POSITION_MATRIX,-0.45 );
                    armR.childs.push(finger3R);
                    //////////////////////////////////////////////////////////////////////////////////////////////////////////
                    // ARMCHILD-------- ARM SIDE (L) --------//////////////////////////////////////////////////////////////
                    let armSideR = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, armSideShape.vertices, armSideShape.faces);
                    LIBS.translateZ(armSideR.POSITION_MATRIX,0 );
                    LIBS.translateX(armSideR.POSITION_MATRIX,-0.3 );
                    armR.childs.push(armSideR);


            //////////////////////////////////////////////////////////////////////////////////////////////////////////
            //////directions : Z: up down  Y:left right X : front back
            // CHILDS4-------- THIGH (L) --------//////////////////////////////////////////////////////////////
            let thighShape = generateEllipsoid(0.8, 0.8, 0.8, 80, 80, [0.2, 0.4, 1.0]);
            let thigh = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, thighShape.vertices, thighShape.faces);
            
            LIBS.translateZ(thigh.POSITION_MATRIX,-1.6 );
            LIBS.translateY(thigh.POSITION_MATRIX,0.5 );
            
            body.childs.push(thigh);
                    //////////////////////////////////////////////////////////////////////////////////////////////////////////
                    // THIGHCHILD-------- Upper Leg (L) --------//////////////////////////////////////////////////////////////
                    let upperLegShape = generateLimb(0.35, 0.25, 0.35, 0.25, 0.8, 40, 40, [0, 0, 0]); // slim top, thicker bottom
                    let leftUpperLeg = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, upperLegShape.vertices, upperLegShape.faces);
                    
                    LIBS.translateZ(leftUpperLeg.POSITION_MATRIX,-1.1 );
                    LIBS.translateY(leftUpperLeg.POSITION_MATRIX,0.3 );

                    
                    thigh.childs.push(leftUpperLeg);
                    //////////////////////////////////////////////////////////////////////////////////////////////////////////
                    // THIGHCHILD-------- Mid Leg (L) --------//////////////////////////////////////////////////////////////
                    let midLegShape = generateLimb(0.25, 0.35, 0.25, 0.35, 0.8, 40, 40, [0, 0, 0]); // slim top, thicker bottom
                    let leftMidLeg = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, midLegShape.vertices, midLegShape.faces);
                    
                    LIBS.translateZ(leftMidLeg.POSITION_MATRIX,-1.6 );
                    LIBS.translateX(leftMidLeg.POSITION_MATRIX,0.2 );
                    LIBS.translateY(leftMidLeg.POSITION_MATRIX,0.3 );

                    LIBS.rotateY(leftMidLeg.POSITION_MATRIX,-Math.PI/5 );
                    
                    thigh.childs.push(leftMidLeg);
                    //////////////////////////////////////////////////////////////////////////////////////////////////////////
                    // THIGHCHILD-------- Lower Leg (L) --------//////////////////////////////////////////////////////////////
                    let lowerLegShape = generateLimb(0.45, 0.25, 0.45, 0.25, 2.5, 40, 40, [0, 0, 0]); // slim top, thicker bottom
                    let leftLowerLeg = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, lowerLegShape.vertices, lowerLegShape.faces);
                    
                    LIBS.translateZ(leftLowerLeg.POSITION_MATRIX,-2.8 );
                    LIBS.translateX(leftLowerLeg.POSITION_MATRIX,-0.2);
                    LIBS.translateY(leftLowerLeg.POSITION_MATRIX,0.3 );


                    LIBS.rotateY(leftLowerLeg.POSITION_MATRIX,Math.PI/5 );

                    
                    thigh.childs.push(leftLowerLeg);
                            //////////////////////////////////////////////////////////////////////////////////////////////////////////
                            // LOWERLEGCHILD-------- TOES (L) --------//////////////////////////////////////////////////////////////
                            let toeShape  = generateEllipsoid(0.3, 0.3, 0.3, 80, 80, [0, 0,0]);
                            let toes = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, toeShape.vertices, toeShape.faces);
                            LIBS.translateZ(toes.POSITION_MATRIX,-1.3 );
                            LIBS.translateX(toes.POSITION_MATRIX,-0.7 );

                            leftLowerLeg.childs.push(toes);

                            ///////////////toe2
                            let toes2 = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, toeShape.vertices, toeShape.faces);
                            LIBS.translateZ(toes2.POSITION_MATRIX,-1.3 );
                            LIBS.translateY(toes2.POSITION_MATRIX,-0.5 );
                            LIBS.translateX(toes2.POSITION_MATRIX,-0.7 );

                            leftLowerLeg.childs.push(toes2);
                            ///////////////toe3
                            let toes3 = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, toeShape.vertices, toeShape.faces);
                            LIBS.translateZ(toes3.POSITION_MATRIX,-1.3 );
                            LIBS.translateY(toes3.POSITION_MATRIX,0.5 );
                            LIBS.translateX(toes3.POSITION_MATRIX,-0.7 );
                            
                            leftLowerLeg.childs.push(toes3);

                            
                            //////////////////////////////////////////////////////////////////////////////////////////////////////////
                            // LOWERLEGCHILD-------- PALM FEET (L) --------//////////////////////////////////////////////////////////////
                            let palmFeetShape  = generateEllipsoid(0.6, 0.6, 0.6, 80, 80, [0, 0, 0]);
                            let palmfeet = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, palmFeetShape.vertices, palmFeetShape.faces);
                            LIBS.translateZ(palmfeet.POSITION_MATRIX,-0.84 );///more minus more down
                            LIBS.translateY(palmfeet.POSITION_MATRIX,0 );
                            LIBS.translateX(palmfeet.POSITION_MATRIX,-0.2);
                            leftLowerLeg.childs.push(palmfeet);
            // CHILDS5-------- THIGH (R) --------//////////////////////////////////////////////////////////////
            let thighR = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, thighShape.vertices, thighShape.faces);
            
            LIBS.translateZ(thighR.POSITION_MATRIX,-1.6 );
            LIBS.translateY(thighR.POSITION_MATRIX,-0.5 );
            
            body.childs.push(thighR);
                    //////////////////////////////////////////////////////////////////////////////////////////////////////////
                    // THIGHCHILD-------- Upper Leg (R) --------//////////////////////////////////////////////////////////////
                    let leftUpperLegR = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, upperLegShape.vertices, upperLegShape.faces);
                    
                    LIBS.translateZ(leftUpperLegR.POSITION_MATRIX,-1.1 );
                    LIBS.translateY(leftUpperLegR.POSITION_MATRIX,-0.3 );

                    thighR.childs.push(leftUpperLegR);
                    //////////////////////////////////////////////////////////////////////////////////////////////////////////
                    // THIGHCHILD-------- Mid Leg (R) --------//////////////////////////////////////////////////////////////
                    let leftMidLegR = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, midLegShape.vertices, midLegShape.faces);
                    
                    LIBS.translateZ(leftMidLegR.POSITION_MATRIX,-1.6 );
                    LIBS.translateX(leftMidLegR.POSITION_MATRIX,0.2 );
                    LIBS.translateY(leftMidLegR.POSITION_MATRIX,-0.3 );
                    LIBS.rotateY(leftMidLegR.POSITION_MATRIX,-Math.PI/5 );
                    
                    thighR.childs.push(leftMidLegR);
                    //////////////////////////////////////////////////////////////////////////////////////////////////////////
                    // THIGHCHILD-------- Lower Leg (R) --------//////////////////////////////////////////////////////////////
                    let leftLowerLegR = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, lowerLegShape.vertices, lowerLegShape.faces);
                    
                    LIBS.translateZ(leftLowerLegR.POSITION_MATRIX,-2.8 );
                    LIBS.translateX(leftLowerLegR.POSITION_MATRIX,-0.2);
                    LIBS.translateY(leftLowerLegR.POSITION_MATRIX,-0.3 );


                    LIBS.rotateY(leftLowerLegR.POSITION_MATRIX,Math.PI/5 );

                    
                    thighR.childs.push(leftLowerLegR);
                            //////////////////////////////////////////////////////////////////////////////////////////////////////////
                            // LOWERLEGCHILD-------- TOES (R) --------//////////////////////////////////////////////////////////////
                            let toesR = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, toeShape.vertices, toeShape.faces);
                            LIBS.translateZ(toesR.POSITION_MATRIX,-1.3 );
                            LIBS.translateX(toesR.POSITION_MATRIX,-0.7 );

                            leftLowerLegR.childs.push(toesR);

                            ///////////////toe2
                            let toes2R = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, toeShape.vertices, toeShape.faces);
                            LIBS.translateZ(toes2R.POSITION_MATRIX,-1.3 );
                            LIBS.translateY(toes2R.POSITION_MATRIX,-0.5 );
                            LIBS.translateX(toes2R.POSITION_MATRIX,-0.7 );

                            leftLowerLegR.childs.push(toes2R);
                            ///////////////toe3
                            let toes3R = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, toeShape.vertices, toeShape.faces);
                            LIBS.translateZ(toes3R.POSITION_MATRIX,-1.3 );
                            LIBS.translateY(toes3R.POSITION_MATRIX,0.5 );
                            LIBS.translateX(toes3R.POSITION_MATRIX,-0.7 );
                            
                            leftLowerLegR.childs.push(toes3R);

                            
                            //////////////////////////////////////////////////////////////////////////////////////////////////////////
                            // LOWERLEGCHILD-------- PALM FEET (R) --------//////////////////////////////////////////////////////////////
                            let palmfeetR = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, palmFeetShape.vertices, palmFeetShape.faces);
                            LIBS.translateZ(palmfeetR.POSITION_MATRIX,-0.9 );
                            LIBS.translateY(palmfeetR.POSITION_MATRIX,0 );
                            LIBS.translateX(palmfeetR.POSITION_MATRIX,-0.3);
                            leftLowerLegR.childs.push(palmfeetR);
                        

            // CHILDS6-------- COLLAR--------//////////////////////////////////////////////////////////////
            let collarShape = generateLimb(0.7, 0.7, 0.7,0.7,0.5, 40, 40, [1, 1, 0.5]); // slim top, thicker bottom
            let collar = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, collarShape.vertices, collarShape.faces);
                    
            LIBS.translateZ(collar.POSITION_MATRIX,0.45 );

                    
            body.childs.push(collar);
            // CHILDS7-------- chestPattern--------//////////////////////////////////////////////////////////////
            let chestPatternShape  = generateEllipticCone(0.1, 0.35, 1.3, 60, 60, [0, 0, 0]);
            let chestPattern = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, chestPatternShape.vertices, chestPatternShape.faces);
                    
            LIBS.translateZ(chestPattern.POSITION_MATRIX,0.3 );
            LIBS.translateY(chestPattern.POSITION_MATRIX,0.3 );//side
            LIBS.translateX(chestPattern.POSITION_MATRIX,-0.75 );//back


            LIBS.rotateX(chestPattern.POSITION_MATRIX, -Math.PI  );
            LIBS.rotateX(chestPattern.POSITION_MATRIX, Math.PI/20  );


                    body.childs.push(chestPattern);
                    // CHILDS7-------- chestPattern(MIRROR--------//////////////////////////////////////////////////////////////
                    let chestPatternR = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, chestPatternShape.vertices, chestPatternShape.faces);
                            
                    LIBS.translateZ(chestPatternR.POSITION_MATRIX,0.3 );
                    LIBS.translateY(chestPatternR.POSITION_MATRIX,-0.3 );//side
                    LIBS.translateX(chestPatternR.POSITION_MATRIX,-0.75 );//back


                    LIBS.rotateX(chestPatternR.POSITION_MATRIX, -Math.PI  );
                    LIBS.rotateX(chestPatternR.POSITION_MATRIX, -Math.PI/20  );


                    body.childs.push(chestPatternR);
                    
            
            // CHILDS7--------TAIL --------//////////////////////////////////////////////////////////////

            let topTailShape = generateTeardrop(0.6, 0.6, 1.5, 40, 40, [0, 0, 0]);
            let topTail = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, topTailShape.vertices, topTailShape.faces);
            // LIBS.translateX(tear.POSITION_MATRIX, -1.32);
            // LIBS.translateY(topTail.POSITION_MATRIX,2.8 );
            LIBS.translateX(topTail.POSITION_MATRIX,2 );
            LIBS.translateZ(topTail.POSITION_MATRIX,-2 );


            LIBS.rotateX(topTail.POSITION_MATRIX, Math.PI / 2);// Z by clock rotation
            LIBS.rotateZ(topTail.POSITION_MATRIX, -Math.PI / 2);// Z by clock rotation

            body.childs.push(topTail);
                //////////////////////////////////////////////////////////////////////////////////////////////////////////
                // TAILCHILD--------TAIL HORN--------//////////////////////////////////////////////////////////////
                let tailHornShape  = generateEllipticCone(1, 0.75, 1.3, 60, 60, [0, 0, 0]);
                let tailhorn = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, tailHornShape.vertices, tailHornShape.faces);
                
                LIBS.translateZ(tailhorn.POSITION_MATRIX,-0.8 );

                LIBS.rotateX(tailhorn.POSITION_MATRIX, Math.PI / 2);// Z by clock rotation
                LIBS.rotateX(tailhorn.POSITION_MATRIX, Math.PI / 7);// Z by clock rotation

                topTail.childs.push(tailhorn);

    

            //////////////////////////////////////////////////////////////////////////////
            body.setup();


        
        
        
        
        
        
let cubeShape = generateRectangularPrism(20, 3, 20, [0, 0, 0.5]);
let cube = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, cubeShape.vertices, cubeShape.faces);

LIBS.translateZ(cube.POSITION_MATRIX,0);
LIBS.translateY(cube.POSITION_MATRIX,-6.8 );//up down
LIBS.rotateY(cube.POSITION_MATRIX, Math.PI / 4);// final
LIBS.rotateX(cube.POSITION_MATRIX, Math.PI / 12);// final


    
    let poleshape = generateLimb(0.5, 0.5, 0.5,0.5,7.5, 40, 40, [0.2, 0.2, 0.2]); // slim top, thicker bottom
    let pole1 = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, poleshape.vertices, poleshape.faces);
     
    LIBS.translateZ(pole1.POSITION_MATRIX,-10);//front back
    LIBS.translateY(pole1.POSITION_MATRIX,5);//up down
    LIBS.translateX(pole1.POSITION_MATRIX,10);//left right

    let pole2 = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, poleshape.vertices, poleshape.faces);
     
    LIBS.translateZ(pole2.POSITION_MATRIX,-10);//front back
    LIBS.translateY(pole2.POSITION_MATRIX,5);//up down
    LIBS.translateX(pole2.POSITION_MATRIX,-10);//left right

    let pole3 = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, poleshape.vertices, poleshape.faces);
     
    LIBS.translateZ(pole3.POSITION_MATRIX,10);//front back
    LIBS.translateY(pole3.POSITION_MATRIX,5);//up down
    LIBS.translateX(pole3.POSITION_MATRIX,10);//left right


    let pole4 = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, poleshape.vertices, poleshape.faces);
     
    LIBS.translateZ(pole4.POSITION_MATRIX,10);//front back
    LIBS.translateY(pole4.POSITION_MATRIX,5);//up down
    LIBS.translateX(pole4.POSITION_MATRIX,-10);//left right


    LIBS.rotateX(pole1.POSITION_MATRIX, Math.PI / 2);// Z by clock rotation
    LIBS.rotateX(pole2.POSITION_MATRIX, Math.PI / 2);// Z by clock rotation
    LIBS.rotateX(pole3.POSITION_MATRIX, Math.PI / 2);// Z by clock rotation
    LIBS.rotateX(pole4.POSITION_MATRIX, Math.PI / 2);// Z by clock rotation

    cube.childs.push(pole1,pole2,pole3,pole4);  


    
    let stringshape = generateLimb(0.25, 0.25, 0.25,0.25,20.5, 40, 40, [0.8, 0.8, 0.8]); // slim top, thicker bottom
    let string1 = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, stringshape.vertices, stringshape.faces);
     
    LIBS.translateZ(string1.POSITION_MATRIX,-10);//front back
    LIBS.translateY(string1.POSITION_MATRIX,5);//up down
    LIBS.translateX(string1.POSITION_MATRIX,0);//left right

    LIBS.rotateY(string1.POSITION_MATRIX, Math.PI / 2);// Z by clock rotation

    let string2 = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, stringshape.vertices, stringshape.faces);
     
    LIBS.translateZ(string2.POSITION_MATRIX,-10);//front back
    LIBS.translateY(string2.POSITION_MATRIX,3);//up down
    LIBS.translateX(string2.POSITION_MATRIX,0);//left right

    LIBS.rotateY(string2.POSITION_MATRIX, Math.PI / 2);// Z by clock rotation

    let string3 = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, stringshape.vertices, stringshape.faces);
     
    LIBS.translateZ(string3.POSITION_MATRIX,-10);//front back
    LIBS.translateY(string3.POSITION_MATRIX,7);//up down
    LIBS.translateX(string3.POSITION_MATRIX,0);//left right

    LIBS.rotateY(string3.POSITION_MATRIX, Math.PI / 2);// Z by clock rotation


    cube.childs.push(string1,string2,string3);  

    let string4 = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, stringshape.vertices, stringshape.faces);
     
    LIBS.translateZ(string4.POSITION_MATRIX,10);//front back
    LIBS.translateY(string4.POSITION_MATRIX,5);//up down
    LIBS.translateX(string4.POSITION_MATRIX,0);//left right

    LIBS.rotateY(string4.POSITION_MATRIX, Math.PI / 2);// Z by clock rotation

    let string5 = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, stringshape.vertices, stringshape.faces);
     
    LIBS.translateZ(string5.POSITION_MATRIX,10);//front back
    LIBS.translateY(string5.POSITION_MATRIX,3);//up down
    LIBS.translateX(string5.POSITION_MATRIX,0);//left right

    LIBS.rotateY(string5.POSITION_MATRIX, Math.PI / 2);// Z by clock rotation

    let string6 = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, stringshape.vertices, stringshape.faces);
     
    LIBS.translateZ(string6.POSITION_MATRIX,10);//front back
    LIBS.translateY(string6.POSITION_MATRIX,7);//up down
    LIBS.translateX(string6.POSITION_MATRIX,0);//left right

    LIBS.rotateY(string6.POSITION_MATRIX, Math.PI / 2);// Z by clock rotation


    cube.childs.push(string4,string5,string6); 

    let string9 = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, stringshape.vertices, stringshape.faces);
     
    LIBS.translateZ(string9.POSITION_MATRIX,0);//front back
    LIBS.translateY(string9.POSITION_MATRIX,7);//up down
    LIBS.translateX(string9.POSITION_MATRIX,10);//left right


    let string7 = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, stringshape.vertices, stringshape.faces);
     
    LIBS.translateZ(string7.POSITION_MATRIX,0);//front back
    LIBS.translateY(string7.POSITION_MATRIX,5);//up down
    LIBS.translateX(string7.POSITION_MATRIX,10);//left right


    let string8 = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, stringshape.vertices, stringshape.faces);
     
    LIBS.translateZ(string8.POSITION_MATRIX,0);//front back
    LIBS.translateY(string8.POSITION_MATRIX,3);//up down
    LIBS.translateX(string8.POSITION_MATRIX,10);//left right



    cube.childs.push(string7,string8,string9); 

     cube.childs.push(string4,string5,string6); 

    let string10 = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, stringshape.vertices, stringshape.faces);
     
    LIBS.translateZ(string10.POSITION_MATRIX,0);//front back
    LIBS.translateY(string10.POSITION_MATRIX,7);//up down
    LIBS.translateX(string10.POSITION_MATRIX,-10);//left right


    let string11 = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, stringshape.vertices, stringshape.faces);
     
    LIBS.translateZ(string11.POSITION_MATRIX,0);//front back
    LIBS.translateY(string11.POSITION_MATRIX,5);//up down
    LIBS.translateX(string11.POSITION_MATRIX,-10);//left right


    let string12 = new MyObject(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, stringshape.vertices, stringshape.faces);
     
    LIBS.translateZ(string12.POSITION_MATRIX,0);//front back
    LIBS.translateY(string12.POSITION_MATRIX,3);//up down
    LIBS.translateX(string12.POSITION_MATRIX,-10);//left right



    cube.childs.push(string10,string11,string12);


cube.setup();
    


    // // ------- CONTROLS FOR EDIT -------- :DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD

    // GL.enable(GL.DEPTH_TEST);
    // GL.clearColor(0.5, 0, 0, 1);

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

    //     body.render(M);
    //     cube.render(M);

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
    //DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD

    // // -------- Animate --------
    // var THETA = 0;
    // GL.enable(GL.DEPTH_TEST);
    // GL.clearColor(0.5, 0.5, 0.5, 1);

    // function animate() {
    //     GL.viewport(0, 0, CANVAS.width, CANVAS.height);
    //     GL.clear(GL.COLOR_BUFFER_BIT | GL.DEPTH_BUFFER_BIT);

    //     let M = LIBS.get_I4();
    //     LIBS.rotateY(M, THETA);
    //     THETA += 0.005;

    //     body.render(M);

    //     requestAnimationFrame(animate);
    // }

    // animate();

    // -------- Animate --------aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
    GL.enable(GL.DEPTH_TEST);
    GL.clearColor(0.5, 0, 0, 1);
    let startTime = performance.now();

    function animate() {
    GL.clear(GL.COLOR_BUFFER_BIT | GL.DEPTH_BUFFER_BIT);
    GL.viewport(0, 0, CANVAS.width, CANVAS.height);

    let now = performance.now();
    let t = (now - startTime) * 0.001; // seconds

    // identity base
    let M = LIBS.get_I4();
    let animBody = LIBS.get_I4(); 

    // reset MOVE_MATRIX for all parts at the start of each frame
    body.MOVE_MATRIX = LIBS.get_I4();
    pupilLeft.MOVE_MATRIX = LIBS.get_I4();
    thigh.MOVE_MATRIX = LIBS.get_I4();
    thighR.MOVE_MATRIX = LIBS.get_I4();


    // =====================================================
    // ===GRADE:SCALING
    // =====================================================
    if (t < 2.0) {
        let p = t / 2.0;
        let scale = 1.0 - p * 2.5;
        pupilLeft.MOVE_MATRIX = LIBS.get_I4();
        LIBS.scale(pupilLeft.MOVE_MATRIX, [scale, scale, scale]);
        pupilRight.MOVE_MATRIX = LIBS.get_I4();
        LIBS.scale(pupilRight.MOVE_MATRIX, [scale, scale, scale]);
        body.MOVE_MATRIX = LIBS.get_I4();
        
        
    }

    // =====================================================
    // === PHASE 2: Run around in circle (2–10s)
    // =====================================================
    else if (t >= 2.0 && t < 10.0) {
pupilLeft.MOVE_MATRIX = LIBS.get_I4();
  pupilRight.MOVE_MATRIX = LIBS.get_I4();
    let tt = t - 2.0;
    let radius = 17;
    let angle = tt * 3.2;

    // Build orbit transform
    let T1 = LIBS.get_I4();
    LIBS.translateY(T1, -radius);

    let R = LIBS.get_I4();
    LIBS.rotateZ(R, angle);

    let T2 = LIBS.get_I4();
    LIBS.translateY(T2, radius);

    // ✅ Recreate animBody each frame
    let temp = LIBS.get_I4();
    let animBody = LIBS.get_I4();
    LIBS.multiply(temp, R, T1);
    LIBS.multiply(animBody, T2, temp);

    // offset to your world position
    LIBS.translateY(animBody, 15);
    LIBS.translateZ(animBody, -7);

    // assign
    body.MOVE_MATRIX = animBody;

    // legs swing
    let legSwing = Math.sin(tt * 24) * (Math.PI / 6);

    let animLegL = LIBS.get_I4();
    let animLegR = LIBS.get_I4();
    LIBS.rotateY(animLegL, legSwing);
    LIBS.rotateY(animLegR, -legSwing);
    thigh.MOVE_MATRIX = animLegL;
    thighR.MOVE_MATRIX = animLegR;





}


// =====================================================
// === PHASE 3: Jump to center (10–12s)
// =====================================================
else if (t >= 10.0 && t < 12.0) {
  let tt = t - 10.0; // time within this phase (0 → 2)
  let p = tt / 2.0;  // normalized 0 → 1

  let animBody = LIBS.get_I4();

  // === Step 1: set where you want it to start ===
  // (this should roughly match where your circle orbit ended)
  LIBS.translateY(animBody, 15);
  LIBS.translateZ(animBody, -10);
  body.MOVE_MATRIX = animBody;
  let jumpHeight = 100.0 * p;

  // move body up
  LIBS.translateZ(body.MOVE_MATRIX, jumpHeight);


}
// =====================================================
// === PHASE 4: GOES DOWN TO THE CENTER
// =====================================================
else if (t >= 12.0 && t < 14.0) {
  let tt = t - 12.0; // time within this phase (0 → 2)
  let p = tt / 2.0;  // normalized 0 → 1

  let animBody = LIBS.get_I4();

  // === Step 1: set where you want it to start ===
  // (this should roughly match where your circle orbit ended)
  LIBS.translateZ(animBody, 100);
  body.MOVE_MATRIX = animBody;
  let jumpHeight = 100.0 * p;

  // move body up
  LIBS.translateZ(body.MOVE_MATRIX, -jumpHeight);


}
else if (t >= 14.0 ) {
  let tt = t - 1.0; // time within this phase (0 → 2)
  let p = tt / 2.0;  // normalized 0 → 1


    // legs swing
    let legSwing = Math.sin(tt * 24) * (Math.PI / 6);

    let animLegL = LIBS.get_I4();
    let animLegR = LIBS.get_I4();
    LIBS.rotateY(animLegL, legSwing);
    LIBS.rotateY(animLegR, -legSwing);
    thigh.MOVE_MATRIX = animLegL;
    thighR.MOVE_MATRIX = animLegR;



}

body.render(M);
cube.render(M);
  requestAnimationFrame(animate);
}

animate();
}



window.addEventListener("load", main);
