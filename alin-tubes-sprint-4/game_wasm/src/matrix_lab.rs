pub const EPS: f64 = 1e-6;

#[derive(Clone, Debug, PartialEq)]
pub struct Matrix {
    pub rows: usize,
    pub cols: usize,
    pub data: Vec<f64>,
}
#[derive(Clone, Debug, PartialEq)]
pub enum NonHomogenSolution {
    Unique(Vec<f64>),
    Infinite,
    Inconsistent,
}
#[derive(Clone, Debug, PartialEq)]
pub enum HomogenSolution {
    TrivialOnly,
    NonTrivial(Vec<f64>),
}



impl Matrix {
    pub fn new(rows: usize, cols: usize, data: Vec<f64>) -> Self {
        assert_eq!(rows.checked_mul(cols), Some(data.len()));
        Self { rows, cols, data }
    }
    pub fn get(&self, row: usize, col: usize) -> f64 {
        assert!(row < self.rows && col < self.cols);
        self.data[row * self.cols + col]
    }
    pub fn set(&mut self, row: usize, col: usize, value: f64) {
        assert!(row < self.rows && col < self.cols);
        self.data[row * self.cols + col] = value;
    }
        pub fn multiply(&self, rhs: &Matrix) -> Option<Matrix> {
        if self.cols != rhs.rows {
            return None;
        }
        let mut out = Matrix::new(self.rows, rhs.cols, vec![0.0; self.rows * rhs.cols]);
        for i in 0..self.rows {
            for j in 0..rhs.cols {
                let mut sum = 0.0;
                for k in 0..self.cols {
                    sum += self.get(i, k) * rhs.get(k, j);
                }
                out.set(i, j, sum);
            }
        }
        Some(out)
    }
    pub fn transpose(&self) -> Matrix {
        let mut out = Matrix::new(self.cols, self.rows, vec![0.0; self.data.len()]);
        for i in 0..self.rows {
            for j in 0..self.cols {
                out.set(j, i, self.get(i, j));
            }
        }
        out
    }
    pub fn det_obe(&self) -> Option<f64> {
        if self.rows != self.cols {
            return None;
        }
        let n = self.rows;
        let mut m = self.clone();
        let mut det = 1.0;
        for c in 0..n {
            // pivot parsial: baris dengan |nilai| terbesar pada kolom c
            let mut p = c;
            for r in c + 1..n {
                if m.get(r, c).abs() > m.get(p, c).abs() {
                    p = r;
                }
            }
            if m.get(p, c).abs() <= EPS {
                return Some(0.0);
            }
            if p != c {
                swap_rows(&mut m, p, c);
                det = -det; // tukar baris mengubah tanda
            }
            let pivot = m.get(c, c);
            det *= pivot;
            for r in c + 1..n {
                let f = m.get(r, c) / pivot;
                for k in c..n {
                    let v = m.get(r, k) - f * m.get(c, k);
                    m.set(r, k, v);
                }
            }
        }
        Some(det)
    }
    pub fn inverse_gauss_jordan(&self) -> Option<Matrix> {
        if self.rows != self.cols {
            return None;
        }
        let n = self.rows;
        let mut m = self.clone();
        let mut inv = identity(n);
        for c in 0..n {
            let mut p = c;
            for r in c + 1..n {
                if m.get(r, c).abs() > m.get(p, c).abs() {
                    p = r;
                }
            }
            if m.get(p, c).abs() <= EPS {
                return None; // singular
            }
            if p != c {
                swap_rows(&mut m, p, c);
                swap_rows(&mut inv, p, c);
            }
            let pivot = m.get(c, c);
            for k in 0..n {
                m.set(c, k, m.get(c, k) / pivot);
                inv.set(c, k, inv.get(c, k) / pivot);
            }
            for r in 0..n {
                if r != c {
                    let f = m.get(r, c);
                    if f != 0.0 {
                        for k in 0..n {
                            m.set(r, k, m.get(r, k) - f * m.get(c, k));
                            inv.set(r, k, inv.get(r, k) - f * inv.get(c, k));
                        }
                    }
                }
            }
        }
        Some(inv)
    }
    pub fn rank_and_nullity(&self) -> (usize, usize) {
        todo!("Tentukan rank dan dimensi kernel.")
    }
}

fn identity(n: usize) -> Matrix {
    let mut m = Matrix::new(n, n, vec![0.0; n * n]);
    for i in 0..n {
        m.set(i, i, 1.0);
    }
    m
}

fn swap_rows(m: &mut Matrix, a: usize, b: usize) {
    if a == b {
        return;
    }
    for k in 0..m.cols {
        m.data.swap(a * m.cols + k, b * m.cols + k);
    }
}

pub fn solve_spl_non_homogen(_a: &Matrix, _b: &[f64]) -> NonHomogenSolution {
    todo!("Bedakan solusi unik, tak hingga, dan sistem tidak konsisten.")
}
pub fn solve_spl_homogen(_a: &Matrix) -> HomogenSolution {
    todo!("Jika ada variabel bebas, kembalikan satu vektor kernel bukan nol.")
}
pub fn cross_product_3d(_a: [f64; 3], _b: [f64; 3]) -> [f64; 3] {
    todo!("Hitung hasil kali silang dengan kaidah tangan kanan.")
}

#[cfg(test)]
mod tests;
