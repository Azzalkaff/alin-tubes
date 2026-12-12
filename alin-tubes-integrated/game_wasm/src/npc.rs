use crate::linalg::{trainer_can_see, Vec2};
use wasm_bindgen::prelude::*;

/// 0.6 px/frame pada 60 FPS (sama dengan Sprint 1), dinyatakan per detik.
const SPEED: f32 = 36.0;
const RANGE: f32 = 72.0;
const FOV_DEGREES: f32 = 60.0;

/// Dosen patroli bolak-balik a <-> b (koordinat piksel, pojok kiri-atas petak).
#[wasm_bindgen]
pub struct Patrol {
    pos: Vec2,
    dir: Vec2,
    a: Vec2,
    b: Vec2,
    to_b: bool,
    spotted: bool,
    spotted_count: u32,
}

#[wasm_bindgen]
impl Patrol {
    #[wasm_bindgen(constructor)]
    pub fn new(ax: f32, ay: f32, bx: f32, by: f32) -> Patrol {
        let a = Vec2::new(ax, ay);
        let b = Vec2::new(bx, by);
        Patrol {
            pos: a,
            dir: b.sub(a).normalize(),
            a,
            b,
            to_b: true,
            spotted: false,
            spotted_count: 0,
        }
    }

    /// Majukan patroli `dt` detik, lalu cek apakah pemain terlihat.
    pub fn update(&mut self, player_x: f32, player_y: f32, dt: f32) {
        let dt = if dt.is_finite() { dt.clamp(0.0, 0.1) } else { 0.0 };
        let step = SPEED * dt;

        let target = if self.to_b { self.b } else { self.a };
        let to_target = target.sub(self.pos); // d = target - posisi
        if to_target.norm() <= step {
            self.pos = target; // sampai ujung: balik arah
            self.to_b = !self.to_b;
        } else {
            let d = to_target.normalize(); // vektor satuan d / ||d||
            self.pos = self.pos.add(d.scale(step));
            self.dir = d; // kerucut pandang ikut berputar
        }

        let seen = trainer_can_see(
            self.pos,
            self.dir,
            Vec2::new(player_x, player_y),
            RANGE,
            FOV_DEGREES,
        );
        if seen && !self.spotted {
            self.spotted_count += 1; // hanya saat baru ketahuan
        }
        self.spotted = seen;
    }

    pub fn pos_x(&self) -> f32 { self.pos.x }
    pub fn pos_y(&self) -> f32 { self.pos.y }
    pub fn dir_x(&self) -> f32 { self.dir.x }
    pub fn dir_y(&self) -> f32 { self.dir.y }
    pub fn is_spotted(&self) -> bool { self.spotted }
    pub fn spotted_count(&self) -> u32 { self.spotted_count }
    pub fn range(&self) -> f32 { RANGE }
    pub fn fov_degrees(&self) -> f32 { FOV_DEGREES }
}

#[cfg(test)]
mod tests {
    use super::*;

        #[test]
    fn moves_toward_b_with_unit_direction() {
        let mut p = Patrol::new(0.0, 0.0, 100.0, 0.0);
        // dt dibatasi 0.1 detik per update: 10 kali 0.1 detik = 36 piksel
        for _ in 0..10 {
            p.update(500.0, 500.0, 0.1);
        }
        assert!((p.pos_x() - 36.0).abs() < 1e-3);
        assert!((p.dir_x() - 1.0).abs() < 1e-6 && p.dir_y().abs() < 1e-6);
    }

    #[test]
    fn turns_around_at_the_end() {
        let mut p = Patrol::new(0.0, 0.0, 5.0, 0.0);
        p.update(500.0, 500.0, 0.1); // maju 3.6 piksel
        p.update(500.0, 500.0, 0.1); // sisa 1.4 < langkah: berhenti di b, lalu balik arah
        assert!((p.pos_x() - 5.0).abs() < 1e-5);
        p.update(500.0, 500.0, 0.1); // mulai berjalan kembali ke a
        assert!(p.pos_x() < 5.0);
        assert!(p.dir_x() < 0.0);
    }

    #[test]
    fn sees_only_in_front_and_counts_each_new_sighting_once() {
        let mut p = Patrol::new(0.0, 0.0, 100.0, 0.0); // menghadap timur
        p.update(40.0, 0.0, 0.0); // di depan, dalam jangkauan
        assert!(p.is_spotted());
        p.update(40.0, 0.0, 0.0); // masih terlihat: tidak menambah hitungan
        assert_eq!(p.spotted_count(), 1);
        p.update(-40.0, 0.0, 0.0); // di belakang
        assert!(!p.is_spotted());
        p.update(0.0, 40.0, 0.0); // di samping (90 derajat)
        assert!(!p.is_spotted());
        p.update(200.0, 0.0, 0.0); // di depan tapi di luar jangkauan
        assert!(!p.is_spotted());
        p.update(40.0, 0.0, 0.0); // terlihat lagi
        assert_eq!(p.spotted_count(), 2);
    }
}