var LIBS = {
    degToRad: function (angle) {
        return (angle * Math.PI / 180);
    },

    get_projection: function (angle, a, zMin, zMax) {
        var tan = Math.tan(LIBS.degToRad(0.5 * angle)),
            A = -(zMax + zMin) / (zMax - zMin),
            B = (-2 * zMax * zMin) / (zMax - zMin);

        return [
            0.5 / tan, 0, 0, 0,
            0, 0.5 * a / tan, 0, 0,
            0, 0, A, -1,
            0, 0, B, 0
        ];
    },

    get_I4: function () {
        return [1, 0, 0, 0,
                0, 1, 0, 0,
                0, 0, 1, 0,
                0, 0, 0, 1];
    },

    set_I4: function (m) {
        m[0] = 1, m[1] = 0, m[2] = 0, m[3] = 0,
        m[4] = 0, m[5] = 1, m[6] = 0, m[7] = 0,
        m[8] = 0, m[9] = 0, m[10] = 1, m[11] = 0,
        m[12] = 0, m[13] = 0, m[14] = 0, m[15] = 1;
    },

    // ✅ NEW FUNCTION ADDED BELOW
    multiply: function (out, a, b) {
         if (!a || !b || !out) {
        console.error("❌ multiply() called with undefined matrix:", { out, a, b });
        throw new Error("Matrix multiply received undefined input.");
    }
        for (var i = 0; i < 4; i++) {
            for (var j = 0; j < 4; j++) {
                out[i*4 + j] =
                    a[i*4 + 0] * b[0*4 + j] +
                    a[i*4 + 1] * b[1*4 + j] +
                    a[i*4 + 2] * b[2*4 + j] +
                    a[i*4 + 3] * b[3*4 + j];
            }
        }
        return out;
    },
    // ✅ END NEW FUNCTION

    rotateX: function (m, angle) {
        var c = Math.cos(angle);
        var s = Math.sin(angle);
        var mv1 = m[1], mv5 = m[5], mv9 = m[9];
        m[1] = m[1] * c - m[2] * s;
        m[5] = m[5] * c - m[6] * s;
        m[9] = m[9] * c - m[10] * s;

        m[2] = m[2] * c + mv1 * s;
        m[6] = m[6] * c + mv5 * s;
        m[10] = m[10] * c + mv9 * s;
    },

    rotateY: function (m, angle) {
        var c = Math.cos(angle);
        var s = Math.sin(angle);
        var mv0 = m[0], mv4 = m[4], mv8 = m[8];
        m[0] = c * m[0] + s * m[2];
        m[4] = c * m[4] + s * m[6];
        m[8] = c * m[8] + s * m[10];

        m[2] = c * m[2] - s * mv0;
        m[6] = c * m[6] - s * mv4;
        m[10] = c * m[10] - s * mv8;
    },

    rotateZ: function (m, angle) {
        var c = Math.cos(angle);
        var s = Math.sin(angle);
        var mv0 = m[0], mv4 = m[4], mv8 = m[8];
        m[0] = c * m[0] - s * m[1];
        m[4] = c * m[4] - s * m[5];
        m[8] = c * m[8] - s * m[9];

        m[1] = c * m[1] + s * mv0;
        m[5] = c * m[5] + s * mv4;
        m[9] = c * m[9] + s * mv8;
    },

    translateZ: function (m, t) {
        m[14] += t;
    },
    translateX: function (m, t) {
        m[12] += t;
    },
    translateY: function (m, t) {
        m[13] += t;
    },

    set_position: function (m, x, y, z) {
        m[12] = x, m[13] = y, m[14] = z;
    },
    scale: function (m, s) {
    // s can be a single number or an array [sx, sy, sz]
    let sx, sy, sz;
    if (Array.isArray(s)) {
        sx = s[0]; sy = s[1]; sz = s[2];
    } else {
        sx = sy = sz = s;
    }

    m[0] *= sx;
    m[1] *= sx;
    m[2] *= sx;
    m[3] *= sx;

    m[4] *= sy;
    m[5] *= sy;
    m[6] *= sy;
    m[7] *= sy;

    m[8] *= sz;
    m[9] *= sz;
    m[10] *= sz;
    m[11] *= sz;
}

};

