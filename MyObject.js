// MyObject.js

export class MyObject {
    GL = null;
    SHADER_PROGRAM = null;

    _position = null;
    _color = null;
    _MMatrix = null;

    OBJECT_VERTEX = null;
    OBJECT_FACES = null;

    vertex = [];
    faces = [];

    POSITION_MATRIX = LIBS.get_I4(); // Mpos
    MOVE_MATRIX = LIBS.get_I4();     // Mmove

    childs = [];

    constructor(GL, SHADER_PROGRAM, _position, _color, _Mmatrix, vertices, faces) {
        this.GL = GL;
        this.SHADER_PROGRAM = SHADER_PROGRAM;
        this._position = _position;
        this._color = _color;
        this._MMatrix = _Mmatrix;
        this.vertex = vertices;
        this.faces = faces;
    }

    setup() {
        this.OBJECT_VERTEX = this.GL.createBuffer();
        this.GL.bindBuffer(this.GL.ARRAY_BUFFER, this.OBJECT_VERTEX);
        this.GL.bufferData(this.GL.ARRAY_BUFFER, new Float32Array(this.vertex), this.GL.STATIC_DRAW);

        this.OBJECT_FACES = this.GL.createBuffer();
        this.GL.bindBuffer(this.GL.ELEMENT_ARRAY_BUFFER, this.OBJECT_FACES);
        this.GL.bufferData(this.GL.ELEMENT_ARRAY_BUFFER, new Uint16Array(this.faces), this.GL.STATIC_DRAW);

        this.childs.forEach(child => child.setup());
    }

render(PARENT_MATRIX) {
    // 1️⃣ Combine POSITION_MATRIX and MOVE_MATRIX into MODEL_MATRIX
    this.MODEL_MATRIX = new Array(16);
    LIBS.multiply(this.MODEL_MATRIX, this.MOVE_MATRIX, this.POSITION_MATRIX);

    // 2️⃣ Multiply by the parent's matrix (if any)
    if (PARENT_MATRIX) {
        const temp = new Array(16);
        LIBS.multiply(temp, this.MODEL_MATRIX, PARENT_MATRIX);
        this.MODEL_MATRIX = temp;
    }

    // 3️⃣ Continue rendering
    this.GL.useProgram(this.SHADER_PROGRAM);
    this.GL.uniformMatrix4fv(this._MMatrix, false, this.MODEL_MATRIX);

    this.GL.bindBuffer(this.GL.ARRAY_BUFFER, this.OBJECT_VERTEX);
    this.GL.vertexAttribPointer(this._position, 3, this.GL.FLOAT, false, 24, 0);
    this.GL.vertexAttribPointer(this._color, 3, this.GL.FLOAT, false, 24, 12);

    this.GL.bindBuffer(this.GL.ELEMENT_ARRAY_BUFFER, this.OBJECT_FACES);
    this.GL.drawElements(this.GL.TRIANGLES, this.faces.length, this.GL.UNSIGNED_SHORT, 0);

    // recursively render children
    this.childs.forEach(child => child.render(this.MODEL_MATRIX));
}


}

//================== Helper ==================
export function pushVertex(vertices, x, y, z, color) {
    vertices.push(x, y, z, ...color);
}

//================== Shapes ==================
export function generateEllipsoid(a, b, c, stacks, slices, color) {
    let vertices = [];
    let faces = [];

    for (let i = 0; i <= stacks; i++) {
        let phi = (i * Math.PI) / stacks;
        for (let j = 0; j <= slices; j++) {
            let theta = (j * 2 * Math.PI) / slices;

            let x = a * Math.sin(phi) * Math.cos(theta);
            let y = b * Math.sin(phi) * Math.sin(theta);
            let z = c * Math.cos(phi); // ✅ correct

            vertices.push(x, y, z, ...color);
        }
    }

    for (let i = 0; i < stacks; i++) {
        for (let j = 0; j < slices; j++) {
            let first = i * (slices + 1) + j;
            let second = first + slices + 1;

            faces.push(first, second, first + 1);
            faces.push(second, second + 1, first + 1);
        }
    }

    return { vertices, faces };
}


export function generateEllipticCone(a, b, c, stack, step, color = [0.2, 0.4, 1.0]) {
    var vertices = [], faces = [];
    for (let i = 0; i <= stack; i++) {
        let v = (i / stack);
        for (let j = 0; j <= step; j++) {
            let u = -Math.PI + (j / step) * 2 * Math.PI;
            let x = a * (1 - v) * Math.cos(u);
            let y = b * (1 - v) * Math.sin(u);
            let z = c * v;
            pushVertex(vertices, x, y, z, color);
        }
    }
    for (let i = 0; i < stack; i++) {
        for (let j = 0; j < step; j++) {
            let f = i * (step + 1) + j;
            let s = f + 1;
            let t = f + (step + 1);
            let fo = t + 1;
            faces.push(f, s, fo, f, fo, t);
        }
    }
    return { vertices, faces };
}
//new
export function generateMask(a, b, c, stack, step, color = [0, 0, 0]) {
    const vertices = [];
    const faces = [];

    for (let i = 0; i <= stack; i++) {
        const v = (i / stack - 0.5) * Math.PI / 1.5; // vertical angle
        for (let j = 0; j <= step; j++) {
            const u = (j / step - 0.5) * Math.PI; // horizontal angle

            // hourglass "pinch" (narrow in center)
            const pinch = 0.4 + 0.6 * Math.pow(Math.cos(u), 2); 

            // vertical bow (slight inward curve)
            const curveY = Math.cos(v) * 0.9 + 0.1;

            // coordinates
            const x = a * Math.sin(u) * pinch;
            const y = b * Math.sin(v) * curveY;
            const z = c * Math.cos(v);

            pushVertex(vertices, x, y, z, color);
        }
    }

    for (let i = 0; i < stack; i++) {
        for (let j = 0; j < step; j++) {
            const first = i * (step + 1) + j;
            const second = first + 1;
            const third = first + (step + 1);
            const fourth = third + 1;
            faces.push(first, second, fourth, first, fourth, third);
        }
    }

    return { vertices, faces };
}
export function generateEllipticParaboloid(a, b, c, stacks, slices, color = [1.0, 0.2, 0.2]) {
    const vertices = [];
    const faces = [];

    for (let i = 0; i <= stacks; i++) {
        const v = i / stacks; // 0 → 1
        for (let j = 0; j <= slices; j++) {
            const u = -Math.PI + (j / slices) * 2 * Math.PI;

            const x = a * v * Math.cos(u);
            const y = b * v * Math.sin(u);
            const z = c * v * v;

            pushVertex(vertices, x, y, z, color);
        }
    }

    for (let i = 0; i < stacks; i++) {
        for (let j = 0; j < slices; j++) {
            const first = i * (slices + 1) + j;
            const second = first + 1;
            const third = first + (slices + 1);
            const fourth = third + 1;

            faces.push(first, second, fourth, first, fourth, third);
        }
    }

    return { vertices, faces };
}
export function generateTeardrop(a, b, c, latBands, longBands, color) {
    let vertices = [];
    let faces = [];

    for (let lat = 0; lat <= latBands; lat++) {
        let theta = (lat * Math.PI) / latBands;
        let sinTheta = Math.sin(theta);
        let cosTheta = Math.cos(theta);

        for (let lon = 0; lon <= longBands; lon++) {
            let phi = (lon * 2 * Math.PI) / longBands;
            let sinPhi = Math.sin(phi);
            let cosPhi = Math.cos(phi);

            // Regular ellipsoid coordinates
            let x = a * sinTheta * cosPhi;
            let y = b * sinTheta * sinPhi;
            let z = c * cosTheta;

            // 👇 Teardrop taper: scale by (1 - z/c) to make top sharper
            let taper = 1 - Math.max(0, z / c);
            x *= (0.6 + 0.4 * taper);  // Adjust smoothness of taper
            y *= (0.6 + 0.4 * taper);

            vertices.push(x, y, z, color[0], color[1], color[2]);
        }
    }

    for (let lat = 0; lat < latBands; lat++) {
        for (let lon = 0; lon < longBands; lon++) {
            let first = lat * (longBands + 1) + lon;
            let second = first + longBands + 1;
            faces.push(first, second, first + 1);
            faces.push(second, second + 1, first + 1);
        }
    }

    return { vertices, faces };
}

export function generateHalfEllipsoid(a, b, c, slices, stacks, color) {
    const vertices = [];
    const faces = [];

    // only bottom half → theta: 0 → π/2
    for (let i = 0; i <= stacks / 2; i++) {
        const theta = (i / stacks) * Math.PI; // π = full height
        for (let j = 0; j <= slices; j++) {
            const phi = (j / slices) * 2 * Math.PI;

            const x = a * Math.sin(theta) * Math.cos(phi);
            const y = b * Math.cos(theta); // height
            const z = c * Math.sin(theta) * Math.sin(phi);

            vertices.push(x, y, z, ...color);
        }
    }

    // create faces
    for (let i = 0; i < stacks / 2; i++) {
        for (let j = 0; j < slices; j++) {
            const first = i * (slices + 1) + j;
            const second = first + slices + 1;
            faces.push(first, second, first + 1);
            faces.push(second, second + 1, first + 1);
        }
    }

    return { vertices, faces };
}
export function generateTriangle(size = 0.2, color = [1, 0, 0]) {
    let vertices = [];
    let faces = [];

    // ✅ consistent vertex push
    pushVertex(vertices, 0.0,  size,  0.0, color);   // top
    pushVertex(vertices, -size, -size, 0.0, color);  // bottom left
    pushVertex(vertices, size, -size,  0.0, color);  // bottom right

    // ✅ consistent face layout (flat)
    faces.push(0, 1, 2);

    return { vertices, faces };
}

//like cylinder with custom top and bottom i think ?
export function generateLimb(aTop, aBottom, bTop, bBottom, length, stacks, slices, color = [0.2, 0.4, 1.0]) {
    const vertices = [];
    const faces = [];

    for (let i = 0; i <= stacks; i++) {
        const v = i / stacks;
        const z = length * (v - 0.5); // center the limb along Z
        const t = v; // 0 → 1 along height

        // interpolate between top and bottom radii
        const a = aTop + (aBottom - aTop) * t;
        const b = bTop + (bBottom - bTop) * t;

        for (let j = 0; j <= slices; j++) {
            const theta = (j / slices) * 2 * Math.PI;
            const x = a * Math.cos(theta);
            const y = b * Math.sin(theta);
            pushVertex(vertices, x, y, z, color);
        }
    }

    // faces
    for (let i = 0; i < stacks; i++) {
        for (let j = 0; j < slices; j++) {
            const first = i * (slices + 1) + j;
            const second = first + slices + 1;
            faces.push(first, second, first + 1);
            faces.push(second, second + 1, first + 1);
        }
    }

    return { vertices, faces };
}


export function generateRectangularPrism(width = 1, height = 1, depth = 1, color = [1.0, 1.0, 1.0]) {
    const vertices = [];
    const faces = [];

    const w = width / 2;
    const h = height / 2;
    const d = depth / 2;

    // 8 corners of the box
    const positions = [
        [-w, -h, -d], // 0 back-bottom-left
        [ w, -h, -d], // 1 back-bottom-right
        [ w,  h, -d], // 2 back-top-right
        [-w,  h, -d], // 3 back-top-left
        [-w, -h,  d], // 4 front-bottom-left
        [ w, -h,  d], // 5 front-bottom-right
        [ w,  h,  d], // 6 front-top-right
        [-w,  h,  d], // 7 front-top-left
    ];

    // Push vertices with color
    for (const [x, y, z] of positions) {
        pushVertex(vertices, x, y, z, color);
    }

    // Define faces (two triangles per side)
    faces.push(
        // back
        0, 1, 2,  0, 2, 3,
        // front
        4, 6, 5,  4, 7, 6,
        // left
        4, 3, 7,  4, 0, 3,
        // right
        1, 5, 6,  1, 6, 2,
        // top
        3, 2, 6,  3, 6, 7,
        // bottom
        4, 5, 1,  4, 1, 0
    );

    return { vertices, faces };
}





