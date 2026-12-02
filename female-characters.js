// Original female heroes created for this website. Kept separate from the
// imported reference roster so build-character-data.cjs cannot overwrite them.
(function () {
  const move = (icon, name, vfx, coreColor, outerColor, ringColor, shape = 'orb') => ({
    icon, name, shout: `${name.toUpperCase()}!`, vfx, shape, coreColor, outerColor,
    ringColor, trailColors: [ringColor, coreColor, outerColor]
  });
  const skins = [
    {id:'luna',gender:'female',category:'wizard',badge:'Nữ Pháp Sư',name:'Luna Ánh Trăng',
      desc:'Điều khiển ánh trăng và che chở đồng đội',cost:0,img:'./assets/characters/luna-moon.png',evolutions:[]},
    {id:'lyra',gender:'female',category:'wizard',badge:'Nữ Pháp Sư',name:'Lyra Cầu Vồng',
      desc:'Biến sắc màu thành phép thuật vui nhộn',cost:0,img:'./assets/characters/lyra-rainbow.png',evolutions:[]},
    {id:'mira',gender:'female',category:'wizard',badge:'Nữ Pháp Sư',name:'Mira Rừng Xanh',
      desc:'Gọi sức mạnh của mầm cây và lá xanh',cost:160,img:'./assets/characters/mira-forest.png',evolutions:[]},
    {id:'nova',gender:'female',category:'wizard',badge:'Nữ Pháp Sư',name:'Nova Tia Chớp',
      desc:'Nhanh nhẹn với những luồng điện lấp lánh',cost:180,img:'./assets/characters/nova-lightning.png',evolutions:[]},
    {id:'soli',gender:'female',category:'wizard',badge:'Nữ Pháp Sư',name:'Soli Đại Dương',
      desc:'Tạo pha lê nước và làn sóng bảo vệ',cost:200,img:'./assets/characters/soli-ocean.png',evolutions:[]},
    {id:'ha',gender:'female',category:'wizard',badge:'Nữ Pháp Sư',name:'Hạ Phượng Hoàng',
      desc:'Đồng hành cùng phượng hoàng lửa ấm áp',cost:220,img:'./assets/characters/ha-phoenix.png',evolutions:[]}
  ];
  const moves = {
    luna:{
      fire:move('🌙','Trăng Khuyết','projectile','#e9d5ff','#8b5cf6','#f5d0fe','energy_disc'),
      lightning:move('✨','Mưa Sao Đêm','volley','#c4b5fd','#6366f1','#ffffff','star'),
      heal:move('🛡️','Ánh Trăng Hộ Mệnh','heal','#a7f3d0','#8b5cf6','#e9d5ff'),
      ultimate:move('🌕','Nguyệt Quang Bùng Nổ','spirit_bomb','#ffffff','#7c3aed','#fde68a','spirit_bomb')
    },
    lyra:{
      fire:move('🌈','Tia Cầu Vồng','beam','#fef08a','#ec4899','#67e8f9'),
      lightning:move('💎','Lăng Kính Sắc Màu','volley','#67e8f9','#f472b6','#fef08a','star'),
      heal:move('💖','Sắc Màu Chữa Lành','heal','#fbcfe8','#14b8a6','#fef3c7','heart'),
      ultimate:move('🦄','Bão Sắc Màu','spiral_beam','#ffffff','#ec4899','#7dd3fc','spirit_bomb')
    },
    mira:{
      fire:move('🍃','Lá Bay','volley','#86efac','#16a34a','#fde68a','leaf'),
      lightning:move('🌿','Dây Leo Kì Diệu','spiral_beam','#bbf7d0','#15803d','#fef08a','leaf'),
      heal:move('🌱','Mầm Xanh Hồi Phục','heal','#bbf7d0','#22c55e','#fef9c3','leaf'),
      ultimate:move('🌳','Rừng Cây Thức Giấc','spirit_bomb','#dcfce7','#166534','#facc15','leaf')
    },
    nova:{
      fire:move('⚡','Chớp Nhí','projectile','#fef08a','#2563eb','#ffffff','electro_ball'),
      lightning:move('🌩️','Tia Sét Liên Hoàn','lightning_storm','#ffffff','#facc15','#93c5fd','electro_ball'),
      heal:move('🔋','Nạp Năng Lượng','heal','#bef264','#2563eb','#fef08a'),
      ultimate:move('🚀','Siêu Bão Điện','spiral_beam','#ffffff','#1d4ed8','#fde047','electro_ball')
    },
    soli:{
      fire:move('💧','Giọt Nước Pha Lê','projectile','#cffafe','#0891b2','#a5f3fc','orb'),
      lightning:move('🌊','Sóng Biển Lấp Lánh','beam','#a5f3fc','#0284c7','#ffffff','air_ring'),
      heal:move('🫧','Bong Bóng Bảo Vệ','heal','#cffafe','#0d9488','#ffffff'),
      ultimate:move('🧊','Đại Dương Pha Lê','spirit_bomb','#ffffff','#0369a1','#67e8f9','spirit_bomb')
    },
    ha:{
      fire:move('🔥','Lông Vũ Lửa','volley','#fde68a','#ea580c','#fef08a','fire_star'),
      lightning:move('🪽','Cánh Phượng Rực Sáng','beam','#fed7aa','#dc2626','#fde047','fire_star'),
      heal:move('❤️','Hơi Ấm Phượng Hoàng','heal','#fecaca','#f97316','#fef3c7','heart'),
      ultimate:move('🦅','Phượng Hoàng Bay Cao','spirit_bomb','#ffffff','#dc2626','#facc15','fire_star')
    }
  };
  window.GameFemaleCharacters = Object.freeze({skins, moves});
})();
