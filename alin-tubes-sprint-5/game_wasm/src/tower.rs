pub const EPS: f64 = 1e-6;

pub type Mat2 = [[f64; 2]; 2];
pub type Vec3 = [f64; 3];

fn all_finite(xs: &[f64]) -> bool {
    xs.iter().all(|x| x.is_finite())
}

fn dot3(a: Vec3, b: Vec3) -> f64 {
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

/// Norma Euclides dengan penskalaan agar tidak overflow/underflow.
fn norm(v: &[f64]) -> f64 {
    let scale = v.iter().fold(0.0_f64, |m, x| m.max(x.abs()));
    if scale == 0.0 {
        return 0.0;
    }
    scale * v.iter().map(|x| (x / scale) * (x / scale)).sum::<f64>().sqrt()
}

/// Vektor `v - c * e`.
fn sub_scaled(v: Vec3, c: f64, e: Vec3) -> Vec3 {
    [v[0] - c * e[0], v[1] - c * e[1], v[2] - c * e[2]]
}

/// Normalisasi; `None` jika norma <= EPS.
fn unit(v: Vec3) -> Option<Vec3> {
    let n = norm(&v);
    if !(n > EPS) {
        return None;
    }
    Some([v[0] / n, v[1] / n, v[2] / n])
}

/// PROGRAM 8 (Minggu 10): Periksa syarat subruang pada sampel.
///
/// `in_set` adalah aturan keanggotaan himpunan bagian dari R^3.
/// Kembalikan `true` hanya jika ketiga syarat terpenuhi pada sampel:
/// 1. vektor nol anggota himpunan,
/// 2. untuk setiap pasangan sampel yang anggota, u + v juga anggota,
/// 3. untuk setiap skalar dan sampel yang anggota, k * u juga anggota.
///
/// Sampel yang bukan anggota diabaikan. Skalar `NaN` atau ±∞ membuat hasil `false`.
/// Hasil `true` hanya berlaku untuk sampel yang diperiksa.
pub fn is_subspace_under_samples(
    in_set: impl Fn(Vec3) -> bool,
    samples: &[Vec3],
    scalars: &[f64],
) -> bool {
    if !all_finite(scalars) {
        return false;
    }
    // 1. vektor nol harus anggota.
    if !in_set([0.0, 0.0, 0.0]) {
        return false;
    }
    // Hanya sampel anggota yang diperiksa.
    let members: Vec<Vec3> = samples.iter().copied().filter(|&u| in_set(u)).collect();
    // 2. tertutup terhadap penjumlahan (semua pasangan, termasuk u + u).
    for &u in &members {
        for &v in &members {
            if !in_set([u[0] + v[0], u[1] + v[1], u[2] + v[2]]) {
                return false;
            }
        }
    }
    // 3. tertutup terhadap perkalian skalar.
    for &k in scalars {
        for &u in &members {
            if !in_set([k * u[0], k * u[1], k * u[2]]) {
                return false;
            }
        }
    }
    true
}

/// PROGRAM 10 (Minggu 12): Ortogonalisasi dan normalisasi Gram-Schmidt di R^3.
///
/// Kembalikan `[e1, e2, e3]` yang ortonormal dan menjangkau ruang yang sama
/// dengan vektor input, dengan `e1` sejajar `v1` dan `span(e1, e2) = span(v1, v2)`.
/// Tanda tiap vektor basis bebas.
/// Kembalikan `None` jika ada residual yang normanya <= EPS atau ada masukan
/// yang tidak berhingga.
pub fn gram_schmidt_3d(v1: Vec3, v2: Vec3, v3: Vec3) -> Option<[Vec3; 3]> {
    if !(all_finite(&v1) && all_finite(&v2) && all_finite(&v3)) {
        return None;
    }
    let e1 = unit(v1)?;
    let e2 = unit(sub_scaled(v2, dot3(v2, e1), e1))?;
    let r3 = sub_scaled(sub_scaled(v3, dot3(v3, e1), e1), dot3(v3, e2), e2);
    let e3 = unit(r3)?;
    Some([e1, e2, e3])
}

/// PROGRAM 11 (Minggu 13): Transformasi linear pada vektor, T(v) = A v.
///
/// `col0` dan `col1` adalah kolom pertama dan kedua dari A.
pub fn apply_linear_transform(col0: [f64; 2], col1: [f64; 2], v: [f64; 2]) -> [f64; 2] {
    [
        col0[0] * v[0] + col1[0] * v[1],
        col0[1] * v[0] + col1[1] * v[1],
    ]
}

/// Transformasi linear pada ruang matriks 2 x 2, T(M) = A M B.
///
/// `a`, `m`, `b` disimpan baris per baris: `a[0]` adalah baris pertama A.
/// Perkalian dari kiri (A) dan dari kanan (B) keduanya diterapkan.
pub fn apply_matrix_operator(a: Mat2, m: Mat2, b: Mat2) -> Mat2 {
    let mul = |x: Mat2, y: Mat2| -> Mat2 {
        let mut out = [[0.0; 2]; 2];
        for i in 0..2 {
            for j in 0..2 {
                out[i][j] = x[i][0] * y[0][j] + x[i][1] * y[1][j];
            }
        }
        out
    };
    mul(mul(a, m), b)
}

/// MINGGU 14: Nilai eigen matriks 2 x 2 dari persamaan karakteristik.
///
/// `det(A - lambda I) = lambda^2 - tr(A) lambda + det(A) = 0`.
/// Kembalikan `Some((kecil, besar))` terurut menaik. Diskriminan dalam toleransi
/// EPS dianggap nol. Kembalikan `None` jika nilai eigen kompleks atau masukan tak hingga.
pub fn eigenvalues_2x2(a: Mat2) -> Option<(f64, f64)> {
    if !all_finite(&[a[0][0], a[0][1], a[1][0], a[1][1]]) {
        return None;
    }
    // Setara dengan tr^2 - 4 det, tetapi lebih stabil secara numerik.
    let half_diff = (a[0][0] - a[1][1]) / 2.0;
    let disc = half_diff * half_diff + a[0][1] * a[1][0];
    let mean = (a[0][0] + a[1][1]) / 2.0;
    // Diskriminan (dalam bentuk tr^2 - 4 det) bernilai 4 * disc.
    if 4.0 * disc.abs() <= EPS {
        return Some((mean, mean));
    }
    if disc < 0.0 {
        return None;
    }
    let root = disc.sqrt();
    let (small, large) = (mean - root, mean + root);
    if small.is_finite() && large.is_finite() {
        Some((small, large))
    } else {
        None
    }
}

/// MINGGU 14: Satu vektor basis ruang eigen untuk `lambda`, yaitu penyelesaian
/// tak nol dari `(A - lambda I) x = 0`.
///
/// Kembalikan `None` jika `lambda` bukan nilai eigen dari A.
/// Kelipatan skalar tak nol dari vektor eigen juga merupakan jawaban yang benar.
pub fn eigenspace_basis_2x2(a: Mat2, lambda: f64) -> Option<[f64; 2]> {
    if !lambda.is_finite() {
        return None;
    }
    let (l1, l2) = eigenvalues_2x2(a)?;
    let tol = EPS * (1.0 + lambda.abs());
    if (lambda - l1).abs() > tol && (lambda - l2).abs() > tol {
        return None;
    }
    // B = A - lambda I. Untuk baris (p, q) yang tak nol, (-q, p) menyelesaikan p x + q y = 0.
    let b = [
        [a[0][0] - lambda, a[0][1]],
        [a[1][0], a[1][1] - lambda],
    ];
    let row = if norm(&b[0]) >= norm(&b[1]) { b[0] } else { b[1] };
    let n = norm(&row);
    if !n.is_finite() {
        return None;
    }
    if n <= EPS {
        // B hampir nol: setiap vektor tak nol adalah vektor eigen (ruang eigen R^2).
        return Some([1.0, 0.0]);
    }
    Some([-row[1] / n, row[0] / n])
}

/// MINGGU 14: Periksa apakah `v` bukan nol adalah vektor eigen untuk `lambda`.
///
/// Syaratnya `||v|| > EPS` dan `||A v - lambda v|| <= tol * ||v||`.
/// Di atas ambang norma tersebut, toleransi residu bersifat relatif terhadap
/// skala vektor. Kembalikan `false` jika ada masukan yang tidak berhingga
/// atau jika `tol < 0`.
pub fn verify_eigenvector(a: Mat2, lambda: f64, v: [f64; 2], tol: f64) -> bool {
    let finite = all_finite(&[a[0][0], a[0][1], a[1][0], a[1][1], lambda, v[0], v[1], tol]);
    if !finite || tol < 0.0 || !(norm(&v) > EPS) {
        return false;
    }
    // Residu bersifat linear terhadap v, jadi bagi v dengan skalanya agar
    // tidak terjadi overflow pada vektor yang sangat besar.
    let scale = v[0].abs().max(v[1].abs());
    let u = [v[0] / scale, v[1] / scale];
    let residual = [
        a[0][0] * u[0] + a[0][1] * u[1] - lambda * u[0],
        a[1][0] * u[0] + a[1][1] * u[1] - lambda * u[1],
    ];
    norm(&residual) <= tol * norm(&u)
}

#[cfg(test)]
mod tests;