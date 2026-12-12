//! Pembungkus WASM untuk `basis.rs` (Bab 4) yang dipakai puzzle tangga di JTK.
//! Logika matematikanya tetap di `basis.rs`; file ini hanya membuka ke JavaScript.

use crate::basis::{coordinates_in_basis, determinant, spans_plane};
use crate::linalg::Vec2;
use wasm_bindgen::prelude::*;

/// det [a b] = ax*by - bx*ay
#[wasm_bindgen]
pub fn basis_determinant(ax: f32, ay: f32, bx: f32, by: f32) -> f32 {
    determinant(Vec2::new(ax, ay), Vec2::new(bx, by))
}

/// true bila a dan b bebas linear (|det| > 1e-6).
#[wasm_bindgen]
pub fn basis_spans_plane(ax: f32, ay: f32, bx: f32, by: f32) -> bool {
    spans_plane(Vec2::new(ax, ay), Vec2::new(bx, by))
}

/// Koordinat target dalam basis (a, b) lewat aturan Cramer.
/// Mengembalikan [c1, c2], atau `undefined` di JS bila a dan b dependen.
#[wasm_bindgen]
pub fn basis_coordinates(
    ax: f32,
    ay: f32,
    bx: f32,
    by: f32,
    tx: f32,
    ty: f32,
) -> Option<Vec<f32>> {
    coordinates_in_basis(Vec2::new(ax, ay), Vec2::new(bx, by), Vec2::new(tx, ty))
        .map(|c| vec![c.x, c.y])
}

/// Memeriksa jawaban pemain: benar bila a, b bebas linear
/// DAN c1*a + c2*b = target (toleransi 1e-3).
#[wasm_bindgen]
pub fn basis_check(
    ax: f32,
    ay: f32,
    bx: f32,
    by: f32,
    tx: f32,
    ty: f32,
    c1: f32,
    c2: f32,
) -> bool {
    if !spans_plane(Vec2::new(ax, ay), Vec2::new(bx, by)) {
        return false;
    }
    let rx = c1 * ax + c2 * bx - tx;
    let ry = c1 * ay + c2 * by - ty;
    rx.abs() < 1e-3 && ry.abs() < 1e-3
}

#[cfg(test)]
mod tests {
    use super::*;

    // Item Sprint 2: A(1,2), B(2,4), C(1,1), D(1,-1); target (4,2).
    #[test]
    fn parallel_items_are_a_trap() {
        assert_eq!(basis_determinant(1.0, 2.0, 2.0, 4.0), 0.0);
        assert!(!basis_spans_plane(1.0, 2.0, 2.0, 4.0));
        assert_eq!(basis_coordinates(1.0, 2.0, 2.0, 4.0, 4.0, 2.0), None);
        assert!(!basis_check(1.0, 2.0, 2.0, 4.0, 4.0, 2.0, 1.0, 1.0));
    }

    #[test]
    fn c_and_d_solve_the_bridge() {
        assert_eq!(
            basis_coordinates(1.0, 1.0, 1.0, -1.0, 4.0, 2.0),
            Some(vec![3.0, 1.0])
        );
        assert!(basis_check(1.0, 1.0, 1.0, -1.0, 4.0, 2.0, 3.0, 1.0));
        assert!(!basis_check(1.0, 1.0, 1.0, -1.0, 4.0, 2.0, 2.0, 1.0));
    }
}