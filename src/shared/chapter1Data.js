'use strict';

/**
 * THE ASHEN VOW — LỜI THỀ TÀN TRO
 * Chapter I: "Người Không Tên" (Vertical Slice — Full Data Definition)
 *
 * Unified data schema designed so Chapters II-V can plug directly into StoryEngine
 * and AbbeyMap without rewriting core systems.
 */

const WORLD_WIDTH = 640;
const WORLD_HEIGHT = 440;

const ROOMS = {
  CELL: {
    id: 'CELL',
    name: 'Phòng Ngủ Cũ',
    shortLabel: 'PHÒNG NGỦ',
    x: 28, y: 170, w: 124, h: 102,
    floorStyle: 'wood_worn',
    baseWarmth: 0.42,
    doors: {
      east: [[208, 236]]
    },
    ambientNote: 'Mùi tro cũ và gỗ ẩm. Ngoài khung cửa hẹp, khu rừng đã hóa xám.'
  },
  ROOM_IV: {
    id: 'ROOM_IV',
    name: 'Phòng Trống IV',
    shortLabel: 'PHÒNG IV',
    x: 28, y: 288, w: 124, h: 104,
    floorStyle: 'wood_cold',
    baseWarmth: 0.25,
    doors: {
      east: [[318, 346]]
    },
    ambientNote: 'Không bảng tên ngoài cửa. Thế nhưng chăn đệm trên giường vẫn còn ấm.'
  },
  WEST_HALL: {
    id: 'WEST_HALL',
    name: 'Hành Lang Tây',
    shortLabel: 'HÀNH LANG TÂY',
    x: 152, y: 158, w: 68, h: 234,
    floorStyle: 'stone_cracked',
    baseWarmth: 0.30,
    doors: {
      north: [[168, 198]],
      west: [[208, 236], [318, 346]],
      east: [[230, 268]]
    },
    ambientNote: 'Những ngọn nến leo lét hắt bóng dài ngược chiều ánh sáng.'
  },
  INFIRMARY: {
    id: 'INFIRMARY',
    name: 'Phòng Y Tế',
    shortLabel: 'PHÒNG Y TẾ',
    x: 28, y: 34, w: 192, h: 124,
    floorStyle: 'stone_herb',
    baseWarmth: 0.55,
    doors: {
      south: [[168, 198]],
      east: [[92, 120]]
    },
    ambientNote: 'Mùi ngải cứu khô, sáp ong và mùi sắt nhẹ của những lọ thuốc an thần.'
  },
  NAVE: {
    id: 'NAVE',
    name: 'Đại Sảnh Nến',
    shortLabel: 'ĐẠI SẢNH NẾN',
    x: 220, y: 58, w: 200, h: 316,
    floorStyle: 'abbey_marble',
    baseWarmth: 0.62,
    doors: {
      west: [[92, 120], [230, 268]],
      east: [[92, 120], [230, 268]]
    },
    ambientNote: 'Trái tim của tu viện Avelorn. Dưới tấm lưới đồng giữa sàn, có thứ gì đó đang khẽ ngân.'
  },
  LIBRARY: {
    id: 'LIBRARY',
    name: 'Thư Viện Cổ',
    shortLabel: 'THƯ VIỆN CỔ',
    x: 420, y: 34, w: 192, h: 158,
    floorStyle: 'wood_archive',
    baseWarmth: 0.48,
    doors: {
      west: [[92, 120]]
    },
    ambientNote: 'Hàng kệ gỗ mục giữ những cuốn sổ tang từ bảy đời mùa đông.'
  },
  CHAPEL: {
    id: 'CHAPEL',
    name: 'Nhà Nguyện Tro',
    shortLabel: 'NHÀ NGUYỆN TRO',
    x: 420, y: 208, w: 192, h: 184,
    floorStyle: 'stone_chapel',
    baseWarmth: 0.34,
    doors: {
      west: [[230, 268]]
    },
    ambientNote: 'Kính màu nứt vỡ lọc thứ ánh sáng xám lạnh. Tro rơi chậm trong từng tia sáng.'
  }
};

// 12 Registered Names in the Abbey Registry (7 present in Ch. I + 5 in sealed East Dormitory for Ch. II)
// Eiren is the 13th person inside the Abbey, absent from the ledger.
const REGISTRY_TWELVE_NAMES = [
  { num: 'I', name: 'Soren', role: 'Tu sĩ canh chuông', wing: 'Đại Sảnh Nến' },
  { num: 'II', name: 'Ilyas', role: 'Người giữ thư viện', wing: 'Thư Viện Cổ' },
  { num: 'III', name: 'Mara', role: 'Nữ y sĩ tu viện', wing: 'Phòng Y Tế' },
  { num: 'IV', name: 'Caelan', role: 'Hiệp sĩ bị khai trừ', wing: 'Đại Sảnh Nến' },
  { num: 'V', name: 'Aldric', role: 'Thợ khắc bia đá', wing: 'Thư Viện Cổ' },
  { num: 'VI', name: 'Vesper', role: 'Ca sĩ lễ cầu hồn', wing: 'Nhà Nguyện Tro' },
  { num: 'VII', name: 'Orin', role: 'Người giữ đèn lồng', wing: 'Nhà Nguyện Tro' },
  { num: 'VIII', name: 'Bram', role: 'Người gác kho than', wing: 'Ký Túc Xá Đông (Niêm phong)' },
  { num: 'IX', name: 'Isolde', role: 'Quý tộc lưu đày', wing: 'Ký Túc Xá Đông (Niêm phong)' },
  { num: 'X', name: 'Thane', role: 'Kẻ chép kinh mù', wing: 'Ký Túc Xá Đông (Niêm phong)' },
  { num: 'XI', name: 'Mireille', role: 'Thợ dệt khăn liệm', wing: 'Ký Túc Xá Đông (Niêm phong)' },
  { num: 'XII', name: 'Rowan', role: 'Kẻ săn tro rừng xám', wing: 'Ký Túc Xá Đông (Niêm phong)' }
];

const NPCS = [
  {
    id: 'soren',
    name: 'Soren',
    title: 'Tu Sĩ Canh Chuông',
    roomId: 'NAVE',
    x: 320, y: 184,
    facing: 'south',
    dialogueId: 'npc_soren'
  },
  {
    id: 'caelan',
    name: 'Caelan',
    title: 'Hiệp Sĩ Bị Khai Trừ',
    roomId: 'NAVE',
    x: 266, y: 318,
    facing: 'east',
    dialogueId: 'npc_caelan'
  },
  {
    id: 'mara',
    name: 'Mara',
    title: 'Nữ Y Sĩ Tu Viện',
    roomId: 'INFIRMARY',
    x: 106, y: 92,
    facing: 'south',
    dialogueId: 'npc_mara'
  },
  {
    id: 'ilyas',
    name: 'Ilyas',
    title: 'Người Giữ Thư Viện',
    roomId: 'LIBRARY',
    x: 492, y: 94,
    facing: 'south',
    dialogueId: 'npc_ilyas'
  },
  {
    id: 'aldric',
    name: 'Aldric',
    title: 'Thợ Khắc Bia Đá',
    roomId: 'LIBRARY',
    x: 564, y: 146,
    facing: 'west',
    dialogueId: 'npc_aldric'
  },
  {
    id: 'vesper',
    name: 'Vesper',
    title: 'Ca Sĩ Lễ Cầu Hồn',
    roomId: 'CHAPEL',
    x: 516, y: 266,
    facing: 'south',
    dialogueId: 'npc_vesper'
  },
  {
    id: 'orin',
    name: 'Orin',
    title: 'Người Giữ Đèn Lồng',
    roomId: 'CHAPEL',
    x: 468, y: 344,
    facing: 'east',
    dialogueId: 'npc_orin'
  }
];

const INTERACTABLES = [
  {
    id: 'cell_mirror',
    name: 'Gương Đồng Ố Mờ',
    roomId: 'CELL',
    x: 124, y: 192,
    kind: 'mirror',
    dialogueId: 'obj_cell_mirror'
  },
  {
    id: 'cell_window',
    name: 'Cửa Sổ Rừng Xám',
    roomId: 'CELL',
    x: 48, y: 196,
    kind: 'window',
    dialogueId: 'obj_cell_window'
  },
  {
    id: 'warm_bed',
    name: 'Chiếc Giường Còn Ấm',
    roomId: 'ROOM_IV',
    x: 70, y: 332,
    kind: 'bed',
    dialogueId: 'obj_warm_bed'
  },
  {
    id: 'room4_plaque',
    name: 'Khung Bảng Tên Trống',
    roomId: 'ROOM_IV',
    x: 132, y: 306,
    kind: 'plaque',
    dialogueId: 'obj_room4_plaque'
  },
  {
    id: 'hall_memorial',
    name: 'Bia Đá Mòn Chữ',
    roomId: 'WEST_HALL',
    x: 174, y: 274,
    kind: 'plaque',
    dialogueId: 'obj_hall_memorial'
  },
  {
    id: 'infirmary_reliquary',
    name: 'Hộp Di Vật Của Mara',
    roomId: 'INFIRMARY',
    x: 56, y: 74,
    kind: 'box',
    dialogueId: 'obj_infirmary_reliquary'
  },
  {
    id: 'infirmary_doses',
    name: 'Khay Thuốc An Thần',
    roomId: 'INFIRMARY',
    x: 162, y: 68,
    kind: 'desk',
    dialogueId: 'obj_infirmary_doses'
  },
  {
    id: 'infirmary_drawer',
    name: 'Ngăn Kéo Tủ Hương Khóa',
    roomId: 'INFIRMARY',
    x: 56, y: 128,
    kind: 'chest',
    dialogueId: 'obj_infirmary_drawer'
  },
  {
    id: 'nave_portrait',
    name: 'Bức Chân Dung Giám Viện',
    roomId: 'NAVE',
    x: 320, y: 78,
    kind: 'portrait',
    dialogueId: 'obj_nave_portrait'
  },
  {
    id: 'nave_grate',
    name: 'Lưới Đồng Hầm Chuông',
    roomId: 'NAVE',
    x: 320, y: 230,
    kind: 'grate',
    dialogueId: 'obj_nave_grate'
  },
  {
    id: 'nave_gate',
    name: 'Cổng Chính Bị Phong Ấn',
    roomId: 'NAVE',
    x: 320, y: 356,
    kind: 'gate',
    dialogueId: 'obj_nave_gate'
  },
  {
    id: 'nave_hearth',
    name: 'Lò Sưởi Tàn Tro',
    roomId: 'NAVE',
    x: 242, y: 158,
    kind: 'hearth',
    dialogueId: 'obj_nave_hearth'
  },
  {
    id: 'library_registry',
    name: 'Sổ Đăng Ký Tu Viện',
    roomId: 'LIBRARY',
    x: 454, y: 138,
    kind: 'lectern',
    dialogueId: 'obj_library_registry'
  },
  {
    id: 'ritual_chest',
    name: 'Rương Hồ Sơ Giao Ước',
    roomId: 'LIBRARY',
    x: 574, y: 76,
    kind: 'chest',
    dialogueId: 'obj_ritual_chest',
    puzzleId: 'ritual_chest'
  },
  {
    id: 'chapel_altar',
    name: 'Bàn Thờ Tro Lạnh',
    roomId: 'CHAPEL',
    x: 556, y: 246,
    kind: 'altar',
    dialogueId: 'obj_chapel_altar'
  },
  {
    id: 'chapel_sealed_wing',
    name: 'Cửa Ký Túc Xá Đông (Niêm Phong)',
    roomId: 'CHAPEL',
    x: 590, y: 332,
    kind: 'gate',
    dialogueId: 'obj_chapel_sealed_wing'
  }
];

const CLUES = {
  winter_seven_years: {
    id: 'winter_seven_years',
    title: 'Mùa Đông Bảy Năm (VII)',
    text: 'Bia khắc trên Cổng Chính ghi: “Vareth từng chịu bảy năm băng giá (VII). Hoàng thất ký giao ước dưới lòng đất: mỗi năm một cái tên đổi lấy mùa xuân.”'
  },
  warm_bed: {
    id: 'warm_bed',
    title: 'Chiếc giường còn ấm ở Phòng IV',
    text: 'Phòng IV không có bảng tên và không hành lý, nhưng chăn gối vẫn còn hơi ấm, vương mùi tuyết tùng và một sợi len màu rượu vang.'
  },
  thirteen_doses: {
    id: 'thirteen_doses',
    title: 'Mười ba lọ thuốc an thần',
    text: 'Trên khay thuốc của Mara có đúng 13 liều vừa pha xong, dù chính tay cô quả quyết tu viện chỉ có 12 cư dân.'
  },
  twelve_names_ledger: {
    id: 'twelve_names_ledger',
    title: 'Sổ đăng ký chỉ ghi 12 cái tên (XII)',
    text: 'Sổ đăng ký tu viện liệt kê chính xác XII (12) cư dân. Tên của Eiren hoàn toàn vắng mặt — nhưng thực tế có 13 người đang ở bên trong.'
  },
  wrist_thirteen: {
    id: 'wrist_thirteen',
    title: 'Lời cảnh báo Tiếng Chuông Thứ XIII',
    text: 'Dòng chữ khắc tro trên cổ tay nhắc đến lần ngân thứ XIII (13). Ai đó đã viết nó trước khi ký ức của Eiren bị xóa.'
  },
  torn_page_handwriting: {
    id: 'torn_page_handwriting',
    title: 'Mảnh trang sổ bị xé cùng nét chữ',
    text: 'Trong Rương Hồ Sơ có một trang danh sách hiến tế bị xé góc — khớp hoàn toàn với vết rách trong cuốn sổ tang của Eiren. Một dòng tên đã bị gạch đè bằng chính nét chữ của Eiren.'
  },
  mara_silver_bell_note: {
    id: 'mara_silver_bell_note',
    title: 'Mảnh giấy trong tủ hương của Mara',
    text: 'Một mảnh giấy ố vàng: “Đứa bé không chết trong tuyết. Người ta đưa nó xuống dưới sàn Đại Sảnh trước khi chuông điểm. Tên nó bắt đầu bằng chữ L...”'
  },
  liora_mirror_echo: {
    id: 'liora_mirror_echo',
    title: 'Bóng hình trong gương đồng',
    text: 'Trong khoảnh khắc nến chập chờn, bóng người sau vai Eiren trong gương không phải mình — mà là một cô gái mặc áo xám, tay cầm chiếc chuông nhỏ.'
  }
};

const ITEMS = {
  silver_ring: {
    id: 'silver_ring',
    name: 'Chiếc nhẫn bạc khắc dấu Vareth',
    description: 'Mặt trong khắc hai chữ cái mờ: “E · L”. Lạnh buốt ngay cả khi áp vào lòng bàn tay.'
  },
  torn_ledger: {
    id: 'torn_ledger',
    name: 'Cuốn sổ tang bị xé trang',
    description: 'Sổ ghi chép tên tuổi các nghi lễ tang lễ của Eiren. Nhiều trang gần cuối bị xé vội, chỉ còn mép giấy răng cưa.'
  },
  wine_wool_thread: {
    id: 'wine_wool_thread',
    name: 'Sợi len màu rượu vang',
    description: 'Nhặt được dưới gối chiếc giường còn ấm ở Phòng IV. Vẫn còn vương chút tro mịn.'
  },
  mara_drawer_key: {
    id: 'mara_drawer_key',
    name: 'Chìa đồng nhỏ của Mara',
    description: 'Mara trao cho bạn sau khi nghe sự thật về lọ thuốc thứ mười ba. Mở được ngăn kéo tủ hương trong Phòng Y Tế.'
  },
  torn_sacrifice_page: {
    id: 'torn_sacrifice_page',
    name: 'Trang danh sách hiến tế bị xé',
    description: 'Khớp khít với mép rách trong sổ tang của Eiren. Một cái tên đã bị gạch bỏ và thay thế bằng mực mới hơn.'
  }
};

const PUZZLES = {
  ritual_chest: {
    id: 'ritual_chest',
    title: 'Khóa Ba Vòng Đồng — Rương Hồ Sơ Giao Ước',
    prompt: 'Ba vòng xoay La Mã giữ chặt nắp rương. Mặt đồng khắc ba câu ngắn:\n• Vòng I: “Số năm mùa đông khóa chặt Vareth.”\n• Vòng II: “Số cái tên được phép tồn tại trong sổ.”\n• Vòng III: “Tiếng chuông mà kẻ không tên không được để ai gọi mình.”',
    wheels: [
      { label: 'Vòng I (Mùa Đông)', options: ['V', 'VII', 'IX', 'XII'] },
      { label: 'Vòng II (Sổ Đăng Ký)', options: ['X', 'XI', 'XII', 'XIII'] },
      { label: 'Vòng III (Tiếng Chuông)', options: ['XI', 'XII', 'XIII', 'XIV'] }
    ],
    solution: ['VII', 'XII', 'XIII'],
    alreadySolvedText: 'Chiếc rương đã mở. Bên trong chỉ còn mùi giấy cũ và tro mịn.',
    failText: 'Ba vòng đồng khựng lại với tiếng lạch cạch khô khốc. Có lẽ các con số thật đang nằm rải rác trên Cổng Chính, Sổ Đăng Ký và chính cổ tay bạn.',
    successText: 'Ba vòng đồng khớp vào nhau. Một tiếng “tách” lạnh lẽo vang lên — nắp rương bật mở, để lộ một mảnh trang sổ bị xé góc có nét chữ quen thuộc đến rợn người.',
    onSolve: {
      addClues: ['torn_page_handwriting'],
      addItems: ['torn_sacrifice_page'],
      setFlags: { ritual_chest_opened: true }
    }
  }
};

const DIALOGUES = {
  // === OPENING MONOLOGUE ===
  intro_wake: {
    speakerId: 'eiren',
    mood: 'haunted',
    lines: [
      'Cái lạnh đánh thức tôi trước khi ký ức kịp quay về.',
      'Tôi đang nằm trong một căn phòng đá xa lạ. Ngoài khung cửa sổ, cả khu rừng đã hóa màu tro xám.',
      'Trong túi áo chỉ còn chiếc nhẫn bạc lạnh buốt và cuốn sổ ghi tên tang lễ bị xé mất nhiều trang. Một cái tên mơ hồ cứ lặp đi lặp lại trong đầu: Liora...',
      'Trên cổ tay trái, một dòng chữ viết bằng mực tro bám chặt vào da: “Khi tiếng chuông thứ mười ba vang lên, đừng để ai gọi tên mình.”'
    ],
    effects: {
      setFlags: { woke_up: true },
      addClues: ['wrist_thirteen']
    }
  },

  // === INTERACTABLES ===
  obj_cell_mirror: {
    variants: [
      {
        when: { clue: 'warm_bed', notClue: 'liora_mirror_echo' },
        speakerId: 'liora',
        mood: 'haunted',
        lines: [
          'Mặt gương đồng mờ hơi sương. Bóng phản chiếu của tôi chậm hơn chuyển động thật nửa nhịp.',
          'Phía sau vai tôi, thoáng hiện một bóng dáng mặc áo choàng tro — đôi mắt ánh bạc nhìn thẳng vào gương, tay nâng một chiếc chuông nhỏ không phát ra tiếng.',
          'Khi tôi quay phắt lại, căn phòng hoàn toàn trống rỗng. Chỉ còn vài hạt tro rơi xuống bệ gương.'
        ],
        effects: { addClues: ['liora_mirror_echo'] }
      },
      {
        speakerId: 'eiren',
        mood: 'calm',
        lines: [
          'Một tấm gương đồng đã ố xanh ở các góc. Gương mặt trong đó hốc hác, mệt mỏi — như thể tôi đã thức trắng nhiều đêm liền.',
          'Dưới lớp bụi mờ, có cảm giác như ai đó vừa đứng nhìn vào tấm gương này trước khi tôi tỉnh dậy.'
        ]
      }
    ]
  },

  obj_cell_window: {
    speakerId: 'eiren',
    mood: 'calm',
    lines: [
      'Bên ngoài tu viện Avelorn, những tán thông cao vút đều phủ một lớp tro xám dày như tuyết.',
      'Không tiếng chim. Không tiếng gió qua lá. Chỉ có màn sương đứng yên như đang chờ đợi một nghi lễ bắt đầu.'
    ]
  },

  obj_warm_bed: {
    variants: [
      {
        when: { notClue: 'warm_bed' },
        speakerId: 'eiren',
        mood: 'shaken',
        lines: [
          'Căn phòng không có hành lý, không nến thắp, không dấu chân trên sàn bụi.',
          'Thế nhưng khi tôi đặt tay lên tấm chăn len... nó vẫn còn ấm. Chiếc gối lõm xuống như thể có người vừa rời khỏi đây vài phút trước.',
          'Kẹp dưới mép gối là một sợi len màu rượu vang, vương mùi tuyết tùng và tro bếp.'
        ],
        effects: {
          addClues: ['warm_bed'],
          addItems: ['wine_wool_thread']
        }
      },
      {
        speakerId: 'eiren',
        mood: 'haunted',
        lines: [
          'Hơi ấm trên tấm chăn đang tan dần. Càng nhìn vào vết lõm trên gối, tôi càng có cảm giác bất an: căn phòng này không trống... mà người ở đây vừa bị ai đó quên mất.'
        ]
      }
    ]
  },

  obj_room4_plaque: {
    speakerId: 'eiren',
    mood: 'calm',
    lines: [
      'Khung đồng gắn trên cửa Phòng IV đã bị cạy mất tấm bảng tên. Những vết xước quanh đinh tán vẫn còn mới, như thể ai đó vội vã xóa đi dấu vết của người từng ngủ bên trong.'
    ]
  },

  obj_hall_memorial: {
    speakerId: 'eiren',
    mood: 'calm',
    lines: [
      'Tấm bia đá áp tường khắc danh sách các vị giám viện cũ của Avelorn. Dòng cuối cùng đã bị đục phẳng, chỉ còn lại những vết đục thô ráp và bụi đá trắng.'
    ]
  },

  obj_infirmary_reliquary: {
    speakerId: 'eiren',
    mood: 'calm',
    lines: [
      'Một chiếc hộp gỗ nhỏ đựng những món đồ rời rạc: một chiếc lục lạc gỗ đã sờn, dải ruy-băng bạc màu, và vài chiếc cúc áo trẻ con.',
      'Mara giữ chúng như báu vật, dù chẳng món nào ghi tên chủ nhân.'
    ]
  },

  obj_infirmary_doses: {
    variants: [
      {
        when: { notClue: 'thirteen_doses' },
        speakerId: 'eiren',
        mood: 'tense',
        lines: [
          'Trên khay gỗ xếp ngay ngắn những lọ thủy tinh nhỏ chứa nước sắc ngải cứu giúp ngủ sâu.',
          'Tôi đếm kỹ hai lần: đúng mười ba lọ. Nhưng trên nhãn gỗ bên cạnh chỉ ghi “Khẩu phần đêm — 12 người”.'
        ],
        effects: { addClues: ['thirteen_doses'] }
      },
      {
        speakerId: 'eiren',
        mood: 'calm',
        lines: [
          'Mười ba lọ thuốc an thần cho một tu viện chỉ thừa nhận mười hai cái tên. Đôi tay của Mara nhớ điều mà tâm trí cô đã quên.'
        ]
      }
    ]
  },

  obj_infirmary_drawer: {
    variants: [
      {
        when: { unlocked: 'infirmary_drawer' },
        speakerId: 'eiren',
        mood: 'haunted',
        lines: [
          'Ngăn kéo tủ hương đã mở. Bên trong chỉ còn mảnh giấy ố vàng nhắc đến đứa trẻ bị đưa xuống dưới sàn Đại Sảnh — tên bắt đầu bằng chữ L.'
        ]
      },
      {
        when: { item: 'mara_drawer_key' },
        speakerId: 'eiren',
        mood: 'shaken',
        lines: [
          'Chiếc chìa đồng của Mara vừa khít ổ khóa. Bên trong ngăn kéo đầy hương khô, giấu một mảnh giấy gấp tư viết bằng nét chữ run rẩy:',
          '“Đứa bé không chết trong tuyết. Người ta đưa nó xuống dưới sàn Đại Sảnh trước khi chuông điểm. Nếu tôi cũng quên khuôn mặt nó, xin ai đó hãy giữ lại chữ cái đầu tiên: L...”'
        ],
        effects: {
          unlock: ['infirmary_drawer'],
          addClues: ['mara_silver_bell_note']
        }
      },
      {
        speakerId: 'eiren',
        mood: 'calm',
        lines: [
          'Một ngăn kéo gỗ khóa chặt bằng ổ đồng nhỏ. Mùi trầm hương cũ rỉ ra qua khe gỗ. Có lẽ chỉ Mara mới giữ chìa khóa này.'
        ]
      }
    ]
  },

  obj_nave_portrait: {
    variants: [
      {
        when: { flag: 'bell1_tolled' },
        speakerId: 'portrait_abbot',
        mood: 'faceless',
        lines: [
          'Bức chân dung sơn dầu lớn treo phía bắc Đại Sảnh đã thay đổi.',
          'Áo choàng, chuỗi hạt, khung vàng vẫn nguyên vẹn — nhưng toàn bộ khuôn mặt đã biến mất, chỉ còn một mảng sơn xám tro phẳng lì như chưa từng có ai vẽ mắt mũi ở đó.',
          'Dưới góc tranh, lớp bụi rơi xuống thành một vệt tro mảnh như nước mắt.'
        ],
        choices: [
          {
            label: 'Khép lại Chương I — Ghi nhận sự kiện Tiếng Chuông Thứ Nhất',
            when: { notFlag: 'chapter1_finished_prompted' },
            next: 'chapter1_outro'
          },
          {
            label: 'Lùi lại và tiếp tục quan sát Đại Sảnh',
            next: null
          }
        ]
      },
      {
        speakerId: 'portrait_abbot',
        mood: 'calm',
        lines: [
          'Chân dung một vị giám viện cổ của Avelorn. Đôi mắt sơn dầu nghiêm nghị dõi xuống toàn bộ Đại Sảnh Nến.',
          'Khung tranh bằng đồng tối màu khắc dòng chữ: “Kẻ giữ chuông không được phép ngoái lại.”'
        ]
      }
    ]
  },

  obj_nave_grate: {
    variants: [
      {
        when: { flag: 'bell1_tolled' },
        speakerId: 'liora',
        mood: 'haunted',
        lines: [
          'Hơi lạnh từ dưới tấm lưới đồng phả lên làm những ngọn nến gần đó tắt phụt.',
          'Trên lớp tro đọng quanh song sắt, những nét chữ mảnh vừa hiện ra như có ngón tay vô hình vẽ từ dưới lên: “Đừng để ai gọi tên anh, Eiren...”'
        ]
      },
      {
        speakerId: 'eiren',
        mood: 'haunted',
        lines: [
          'Một tấm lưới đồng dày niêm phong miệng hầm sâu hun hút giữa Đại Sảnh. Bên dưới tối đen như mực.',
          'Dù không có gió, tôi vẫn cảm nhận được một nhịp rung rất khẽ dội qua đế giày — như tiếng ngân dư âm của một chiếc chuông khổng lồ.'
        ]
      }
    ]
  },

  obj_nave_gate: {
    variants: [
      {
        when: { notClue: 'winter_seven_years' },
        speakerId: 'eiren',
        mood: 'calm',
        lines: [
          'Cánh cổng sắt của tu viện bị phủ kín bởi một lớp băng xám không tan. Không ổ khóa nào lay chuyển được.',
          'Trên vòm đá phía trên khắc hàng chữ cổ của vương quốc Vareth: “Sau bảy năm mùa đông (VII), hoàng thất lập giao ước dưới lòng đất. Mỗi năm một cái tên tự nguyện tan vào tro, đổi lấy mùa xuân trở về.”'
        ],
        effects: { addClues: ['winter_seven_years'] }
      },
      {
        speakerId: 'eiren',
        mood: 'calm',
        lines: [
          'Cổng chính vẫn đóng băng cứng. Dòng khắc về Mùa Đông Bảy Năm (VII) lạnh lẽo như một bản án không có ngày hết hạn.'
        ]
      }
    ]
  },

  obj_nave_hearth: {
    variants: [
      {
        when: { flag: 'bell1_tolled' },
        speakerId: 'eiren',
        mood: 'haunted',
        lines: [
          'Ngọn lửa trong lò sưởi đã tắt hẳn ngay khi tiếng chuông thứ nhất vang lên. Chỉ còn đống tro nguội lạnh ngắt, tỏa ra thứ hơi ẩm xám xịt.'
        ]
      },
      {
        speakerId: 'eiren',
        mood: 'calm',
        lines: [
          'Lò sưởi vẫn còn vài thanh củi cháy dở, hắt ánh vàng yếu ớt lên bức tường đá. Thế nhưng hơi ấm dường như càng lúc càng mỏng đi.'
        ]
      }
    ]
  },

  obj_library_registry: {
    variants: [
      {
        when: { notClue: 'twelve_names_ledger' },
        speakerId: 'eiren',
        mood: 'shaken',
        openRegistryModal: true,
        lines: [
          'Cuốn Sổ Đăng Ký Cư Dân của Tu Viện Avelorn nằm mở trên bục đọc.',
          'Từ số I đến số XII — chỉ có đúng mười hai cái tên. Tôi lật đi lật lại trang giấy dày: tên tôi hoàn toàn không tồn tại ở đây.',
          'Nếu sổ chỉ ghi 12 người, vậy tôi là người thứ 13... hay một trong số họ không nên có mặt?'
        ],
        effects: { addClues: ['twelve_names_ledger'] }
      },
      {
        speakerId: 'eiren',
        mood: 'calm',
        openRegistryModal: true,
        lines: [
          'Sổ Đăng Ký Tu Viện vẫn chỉ ghi đúng XII (12) cái tên. Bảy người đang ở quanh các sảnh chính, năm người còn lại thuộc Ký Túc Xá Đông đang bị niêm phong.'
        ]
      }
    ]
  },

  obj_ritual_chest: {
    variants: [
      {
        when: { unlocked: 'ritual_chest', notFlag: 'page_choice_made' },
        speakerId: 'eiren',
        mood: 'shaken',
        lines: [
          'Tôi cầm mảnh trang sổ bị xé trên tay. Vết rách khớp hoàn toàn với cuốn sổ tang lễ trong túi áo tôi.',
          'Kinh khủng hơn cả: nét mực gạch xóa một cái tên trên danh sách hiến tế giống hệt nét chữ của chính tôi.',
          'Ai đó trong tu viện này sẽ muốn biết — hoặc muốn tiêu hủy bằng chứng này.'
        ],
        choices: [
          {
            label: 'Giấu kín mảnh trang sổ trong cuốn sổ của mình',
            effects: {
              setFlags: { page_choice_made: true, page_holder: 'eiren' },
              choice: {
                id: 'choice_torn_page',
                label: 'Giữ kín trang sổ hiến tế',
                summary: 'Bạn giấu bằng chứng nét chữ của chính mình khỏi cả Ilyas lẫn Soren.'
              }
            },
            next: 'choice_page_keep'
          },
          {
            label: 'Quyết định sẽ mang trang sổ đưa cho Ilyas tra cứu',
            effects: {
              setFlags: { page_choice_made: true, page_holder: 'ilyas' },
              trust: { ilyas: 2 },
              teachNpc: [['ilyas', 'torn_page']],
              choice: {
                id: 'choice_torn_page',
                label: 'Trao trang sổ cho Ilyas',
                summary: 'Bạn tin tưởng Ilyas và để ông giữ mảnh danh sách hiến tế có nét chữ của mình.'
              }
            },
            next: 'choice_page_ilyas'
          },
          {
            label: 'Quyết định mang trang sổ ra đối chất với Soren',
            effects: {
              setFlags: { page_choice_made: true, page_holder: 'soren' },
              trust: { soren: 2, ilyas: -1 },
              teachNpc: [['soren', 'torn_page']],
              choice: {
                id: 'choice_torn_page',
                label: 'Đối chất với Soren bằng trang sổ',
                summary: 'Bạn chọn thẳng thắn đối mặt với Tu sĩ Canh Chuông về danh sách hiến tế bị sửa.'
              }
            },
            next: 'choice_page_soren'
          }
        ]
      },
      {
        when: { unlocked: 'ritual_chest' },
        speakerId: 'eiren',
        mood: 'calm',
        lines: [
          'Rương Hồ Sơ Giao Ước đã mở trống. Mùi sáp niêm phong vỡ vụn vẫn còn vương trên đầu ngón tay.'
        ]
      },
      {
        speakerId: 'eiren',
        mood: 'tense',
        openPuzzleId: 'ritual_chest',
        lines: [
          'Một chiếc rương gỗ mun gia cố bằng đồng, khóa bởi ba vòng số La Mã. Đây là nơi lưu hồ sơ nghi lễ các năm trước.'
        ]
      }
    ]
  },

  choice_page_keep: {
    speakerId: 'eiren',
    mood: 'haunted',
    lines: [
      'Tôi kẹp mảnh giấy vào sâu trong cuốn sổ tang của mình. Nếu nét chữ đó thực sự là của tôi... thì trước khi hiểu rõ bản thân đã làm gì, tôi không thể trao lưỡi dao này cho bất kỳ ai.',
      'Từ hướng Đại Sảnh Nến, mặt sàn bỗng rung nhẹ một hồi trầm đục.'
    ]
  },

  choice_page_ilyas: {
    speakerId: 'ilyas',
    mood: 'shaken',
    lines: [
      'Ilyas run tay khi nhận lấy mảnh giấy. Đôi mắt sau cặp kính đồng mở lớn khi thấy dấu triện hoàng thất bị xé dở.',
      '“Nét mực này... sao nó lại nằm trong rương niêm phong? Eiren, nếu giao ước bị sửa đổi, cả vương quốc sẽ phải trả giá. Hãy để ta giữ nó an toàn trước khi Soren phát hiện.”',
      'Vừa dứt lời, một hồi rung trầm đục dội lên từ hướng Đại Sảnh Nến.'
    ]
  },

  choice_page_soren: {
    speakerId: 'soren',
    mood: 'tense',
    lines: [
      'Tôi bước nhanh tới đưa mảnh trang sổ cho Soren xem. Ông không hề tỏ ra ngạc nhiên — chỉ khẽ khép mắt như đã chờ ngày này từ lâu.',
      '“Ngươi đã tìm thấy nó sớm hơn ta tưởng. Một sự hy sinh có thể là lòng nhân từ nếu nó cứu được hàng nghìn người, Eiren. Nhưng kẻ tự ý sửa tên trong sổ... chính là kẻ đánh thức chiếc chuông.”',
      'Một hồi rung trầm đục bỗng dội lên ngay dưới sàn Đại Sảnh Nến.'
    ]
  },

  obj_chapel_altar: {
    speakerId: 'eiren',
    mood: 'calm',
    lines: [
      'Trên bàn thờ không có tượng thần, chỉ có một chiếc bát đá đầy tro trắng và mười hai ngọn nến sắp tàn. Một ngọn nến thứ mười ba nằm gãy đôi dưới chân bệ.'
    ]
  },

  obj_chapel_sealed_wing: {
    speakerId: 'eiren',
    mood: 'calm',
    lines: [
      'Cánh cửa sắt dẫn sang Ký Túc Xá Đông bị khóa bằng bùa sáp đỏ của tu viện. Năm tấm bảng đồng gắn bên khung cửa ghi tên những cư dân đang ngủ say phía sau: Bram, Isolde, Thane, Mireille, Rowan.',
      'Cánh cửa này sẽ không mở cho đến khi nghi lễ bước sang đêm tiếp theo. (Khu vực mở khóa ở Chương II)'
    ]
  },

  // === NPC DIALOGUES (React only to facts they know & trust/choices) ===
  npc_soren: {
    variants: [
      {
        when: { flag: 'bell1_tolled', npcKnows: ['soren', 'torn_page'] },
        speakerId: 'soren',
        mood: 'solemn',
        lines: [
          '“Tiếng chuông đầu tiên đã điểm. Ngươi thấy bức chân dung phía bắc rồi chứ? Cõi Tro không lấy mạng ai ngay lập tức — nó bắt đầu bằng việc xóa đi gương mặt.”',
          '“Vì ngươi đã dám đưa mảnh trang sổ cho ta, ta sẽ nói thật một điều: chiếc chuông dưới hầm không chỉ gọi tên người bị chọn. Nó đang gọi tên kẻ đã nợ giao ước.”'
        ]
      },
      {
        when: { flag: 'bell1_tolled' },
        speakerId: 'soren',
        mood: 'tense',
        lines: [
          '“Tiếng chuông đầu tiên vừa ngân lên, sớm hơn nửa đêm. Bức chân dung trên tường đã mất mặt — dấu hiệu giao ước đang bị khuấy động.”',
          '“Hãy cẩn thận những gì ngươi đang giấu trong túi áo, người lạ. Sự im lặng đôi khi giết chết nhiều người hơn một lời thề.”'
        ]
      },
      {
        speakerId: 'soren',
        mood: 'calm',
        lines: [
          '“Bình an cho ngươi... dù đêm nay ở Avelorn không còn bình an nữa. Ta là Soren, người canh giữ chiếc chuông dưới sàn Đại Sảnh.”',
          '“Đừng cố mở cổng chính. Khi rừng đã hóa xám và lời thề thứ mười ba cận kề, không ai được phép rời đi trước khi tiếng chuông chấm dứt.”'
        ],
        choices: [
          {
            label: '“Ông có biết vì sao tên tôi không có trong sổ đăng ký không?”',
            when: { clue: 'twelve_names_ledger' },
            next: 'soren_ask_ledger'
          },
          {
            label: '“Tại sao lại phải duy trì một giao ước tàn nhẫn như vậy?”',
            next: 'soren_ask_vow'
          },
          {
            label: '“Tôi sẽ quay lại sau.”',
            next: null
          }
        ]
      }
    ]
  },

  soren_ask_ledger: {
    speakerId: 'soren',
    mood: 'solemn',
    lines: [
      'Soren nhìn xuống tấm lưới đồng dưới chân, giọng trầm như đá:',
      '“Sổ đăng ký chỉ ghi những người thuộc về thế giới này. Nếu tên ngươi không có trong đó... hãy cầu nguyện rằng đó chỉ là sai sót của Ilyas, chứ không phải vì ngươi đã từng bước một chân vào Cõi Tro.”'
    ]
  },

  soren_ask_vow: {
    speakerId: 'soren',
    mood: 'solemn',
    lines: [
      '“Ngươi gọi nó là tàn nhẫn vì ngươi không nhớ mùa đông kéo dài bảy năm. Trẻ con chết cóng trong nôi, đồng ruộng hóa đá.”',
      '“Một sự hy sinh có thể là lòng nhân từ, nếu nó cứu được hàng nghìn sinh mạng khỏi bị chôn vùi dưới tuyết.”'
    ]
  },

  npc_caelan: {
    variants: [
      {
        when: { flag: 'bell1_tolled', flag2: null, npcKnows: ['caelan', 'wrist_mark'] },
        speakerId: 'caelan',
        mood: 'tense',
        lines: [
          'Caelan đặt tay lên chuôi kiếm cùn, ánh mắt cảnh giác quét về phía Soren:',
          '“Tiếng chuông vừa rồi làm bức chân dung mất mặt. Ngươi nghe rõ ta nói đây, Eiren: vì ngươi đã thành thật cho ta xem cổ tay, ta sẽ đứng về phía ngươi. Đừng để Soren dồn ngươi xuống hầm một mình.”'
        ]
      },
      {
        when: { flag: 'bell1_tolled' },
        speakerId: 'caelan',
        mood: 'stern',
        lines: [
          'Caelan khoanh tay, ánh nhìn lạnh như thép:',
          '“Tiếng chuông đã vang, và bức chân dung mất mặt. Ngươi nói dối về thân phận của mình, rồi đúng lúc ngươi xuất hiện thì lời nguyền trở chứng. Từ giờ ta sẽ không rời mắt khỏi ngươi.”'
        ]
      },
      {
        when: { flag: 'caelan_wrist_choice_done' },
        speakerId: 'caelan',
        mood: 'calm',
        lines: [
          '“Ta từng là hiệp sĩ hộ tống những đoàn người hiến tế về Avelorn. Đến khi nhận ra họ không còn là người tự nguyện nữa... thì tay ta đã nhúng chàm quá sâu rồi.”'
        ]
      },
      {
        speakerId: 'caelan',
        mood: 'stern',
        lines: [
          'Người đàn ông mặc giáp sờn ngước lên từ bên lò sưởi. Một vết sẹo dài chạy ngang gò má ông.',
          '“Ta là Caelan. Ta không nhớ đã thấy ngươi trong đoàn người đến tu viện chiều qua. Chiếc nhẫn bạc trên tay ngươi... đó là dấu của quan ghi chép hoàng thất. Và cổ tay ngươi đang giấu cái gì?”'
        ],
        choices: [
          {
            label: 'Cho Caelan xem dòng chữ tro trên cổ tay và nói thật mình mất ký ức',
            effects: {
              setFlags: { caelan_wrist_choice_done: true, showed_wrist_caelan: true },
              trust: { caelan: 2 },
              teachNpc: [['caelan', 'wrist_mark']],
              choice: {
                id: 'choice_caelan_wrist',
                label: 'Thành thật với Caelan về dòng chữ trên cổ tay',
                summary: 'Caelan tin tưởng bạn và hứa sẽ canh chừng Soren giúp bạn.'
              }
            },
            next: 'caelan_truth'
          },
          {
            label: 'Kéo tay áo che đi và nói mình chỉ là kẻ lỡ đường mắc kẹt',
            effects: {
              setFlags: { caelan_wrist_choice_done: true, hid_wrist_caelan: true },
              trust: { caelan: -1 },
              choice: {
                id: 'choice_caelan_wrist',
                label: 'Giấu dòng chữ cổ tay khỏi Caelan',
                summary: 'Caelan nghi ngờ bạn đang che giấu liên hệ với triều đình.'
              }
            },
            next: 'caelan_lie'
          }
        ]
      }
    ]
  },

  caelan_truth: {
    speakerId: 'caelan',
    mood: 'tense',
    lines: [
      'Caelan cúi nhìn dòng chữ tro khắc trên cổ tay bạn, sắc mặt ông tối sầm lại.',
      '“‘Đừng để ai gọi tên mình’... Ta từng nghe một kẻ bị đưa xuống hầm thì thầm câu giống hệt thế ba năm trước. Cảm ơn vì đã không nói dối ta. Hãy kiểm tra Phòng Trống IV và Thư Viện — có gì đó rất sai ở đây.”'
    ]
  },

  caelan_lie: {
    speakerId: 'caelan',
    mood: 'stern',
    lines: [
      'Caelan cười nhạt, không giấu vẻ mỉa mai:',
      '“Kẻ lỡ đường không đeo nhẫn bạc của hoàng thất Vareth. Ngươi muốn giữ bí mật thì cứ giữ — nhưng ở nơi này, bí mật chưa bao giờ cứu được ai.”'
    ]
  },

  npc_mara: {
    variants: [
      {
        when: { flag: 'bell1_tolled', npcKnows: ['mara', 'thirteen_doses'] },
        speakerId: 'mara',
        mood: 'grief',
        lines: [
          'Mara ôm chặt chiếc hộp di vật vào ngực, giọng run run nhưng ánh mắt đã tỉnh táo hơn:',
          '“Khi tiếng chuông vang lên, tôi bỗng nhớ ra tiếng cười của một đứa trẻ... chỉ một giây thôi rồi lại tan mất. Cảm ơn anh đã không để tôi sống trong lời nói dối, Eiren.”'
        ]
      },
      {
        when: { flag: 'bell1_tolled' },
        speakerId: 'mara',
        mood: 'shaken',
        lines: [
          'Mara đứng lặng bên bàn thuốc, tay siết chặt mảnh khăn trắng:',
          '“Tiếng chuông vừa rồi... sao tôi cứ có cảm giác mình vừa đánh mất thứ gì đó rất quan trọng, nhưng không thể nhớ nổi nó là gì?”'
        ]
      },
      {
        when: { clue: 'thirteen_doses', notFlag: 'mara_choice_done' },
        speakerId: 'mara',
        mood: 'grief',
        lines: [
          '“Tôi là Mara, phụ trách phòng y tế. Anh trông nhợt nhạt lắm... nhưng đừng lo, tôi đã pha sẵn đủ mười hai liều thuốc an thần cho đêm nay.”',
          'Cô khựng lại khi thấy ánh mắt tôi nhìn sang khay thuốc gỗ.'
        ],
        choices: [
          {
            label: 'Nói thật: “Trên khay có 13 liều. Có người ở đây đã bị xóa khỏi ký ức của cô.”',
            effects: {
              setFlags: { mara_choice_done: true, told_mara_truth: true },
              trust: { mara: 2 },
              teachNpc: [['mara', 'thirteen_doses']],
              addItems: ['mara_drawer_key'],
              choice: {
                id: 'choice_mara_truth',
                label: 'Nói thật với Mara về liều thuốc thứ 13',
                summary: 'Mara chấp nhận nỗi đau, trao chìa khóa tủ hương cho bạn.'
              }
            },
            next: 'mara_truth_reply'
          },
          {
            label: 'Giấu đi để cô không hoảng loạn: “Có lẽ tôi nhìn nhầm thôi, cảm ơn cô.”',
            effects: {
              setFlags: { mara_choice_done: true, spared_mara: true },
              choice: {
                id: 'choice_mara_truth',
                label: 'Giấu sự thật để bảo vệ tâm trí Mara',
                summary: 'Mara giữ được bình tĩnh tạm thời, nhưng không mở lòng về chiếc tủ hương.'
              }
            },
            next: 'mara_spare_reply'
          }
        ]
      },
      {
        speakerId: 'mara',
        mood: 'calm',
        lines: [
          '“Tôi là Mara. Nếu anh thấy chóng mặt hay nghe tiếng ù trong tai, hãy ghé lại đây. Mùa đông quanh tu viện này khiến trí nhớ con người dễ rạn nứt lắm.”',
          '“Tôi hay giữ lại mấy món đồ nhỏ không ai nhận. Biết đâu một ngày nào đó, chủ nhân của chúng sẽ quay lại...”'
        ]
      }
    ]
  },

  mara_truth_reply: {
    speakerId: 'mara',
    mood: 'shaken',
    lines: [
      'Mara quay sang đếm từng lọ thủy tinh. Đến lọ thứ mười ba, bàn tay cô bất giác run lên.',
      '“Mười ba... Tại sao tay tôi lại pha thêm một liều? Giống như... chiếc lục lạc gỗ trong hộp kia. Tôi biết mình từng có một đứa con, nhưng tôi không thể nhớ nổi khuôn mặt nó.”',
      'Cô rút từ tạp dề ra một chiếc chìa đồng nhỏ đặt vào tay tôi: “Cầm lấy chìa tủ hương đi. Có thứ tôi tự viết cho chính mình từ lâu, nhưng chưa bao giờ đủ can đảm mở lại.”'
    ]
  },

  mara_spare_reply: {
    speakerId: 'mara',
    mood: 'calm',
    lines: [
      'Mara thở phào nhẹ nhõm, mỉm cười buồn bã:',
      '“Phải rồi, ánh nến ở đây hay đánh lừa mắt lắm. Anh đi nghỉ sớm đi, đừng xuống gần tấm lưới đồng ngoài Đại Sảnh.”'
    ]
  },

  npc_ilyas: {
    variants: [
      {
        when: { flag: 'bell1_tolled', npcKnows: ['ilyas', 'torn_page'] },
        speakerId: 'ilyas',
        mood: 'shaken',
        lines: [
          'Ilyas nắm chặt mép bàn đọc, kính đồng trượt xuống sống mũi:',
          '“Mảnh trang sổ ngươi đưa ta... đúng là từ hồ sơ hiến tế bảy năm trước. Tiếng chuông thứ nhất đã điểm, và bức chân dung Giám viện vừa mất mặt. Nếu ta phá bỏ giao ước, cả Vareth sẽ chìm trong băng tuyết vĩnh viễn — nhưng giữ nó thì...”'
        ]
      },
      {
        when: { flag: 'bell1_tolled' },
        speakerId: 'ilyas',
        mood: 'tense',
        lines: [
          '“Tiếng chuông thứ nhất đã vang lên. Bức chân dung ngoài sảnh đã bị xóa mặt... Ta đã cảnh báo rằng đừng ai chạm vào những hồ sơ cũ!”'
        ]
      },
      {
        speakerId: 'ilyas',
        mood: 'weary',
        lines: [
          'Người đàn ông tóc bạc chỉnh lại cặp kính đồng, ánh mắt mệt mỏi liếc qua cuốn sổ dày trước mặt.',
          '“Ta là Ilyas, người giữ thư viện Avelorn. Sổ đăng ký cư dân nằm ngay trên bục đọc nếu ngươi cần tra cứu — nhưng đừng động vào chiếc rương hồ sơ niêm phong ở góc phòng.”'
        ],
        choices: [
          {
            label: 'Hỏi về chiếc giường còn ấm ở Phòng IV',
            when: { clue: 'warm_bed' },
            next: 'ilyas_warm_bed'
          },
          {
            label: 'Hỏi về giao ước cổ của Vareth',
            next: 'ilyas_vow'
          },
          {
            label: 'Rời đi',
            next: null
          }
        ]
      }
    ]
  },

  ilyas_warm_bed: {
    speakerId: 'ilyas',
    mood: 'tense',
    lines: [
      'Ilyas thoáng khựng lại, ngòi bút lông ngỗng nhỏ một giọt mực đen xuống giấy:',
      '“Phòng IV bỏ trống từ mùa đông trước. Không ai ngủ ở đó cả. Nếu ngươi thấy chăn ấm... thì đó chỉ là ảo giác vì cái lạnh thôi.”'
    ]
  },

  ilyas_vow: {
    speakerId: 'ilyas',
    mood: 'weary',
    lines: [
      '“Ta biết sự thật về giao ước nhiều hơn bất kỳ ai ở đây. Triều đình không còn chờ người tự nguyện nữa... nhưng nếu phá vỡ giao ước, mùa đông bảy năm sẽ trở lại và nuốt chửng cả vương quốc. Ngươi có dám gánh lấy cái chết của hàng vạn người không?”'
    ]
  },

  npc_aldric: {
    speakerId: 'aldric',
    mood: 'weary',
    lines: [
      'Người thợ đá già phủi lớp bụi trắng trên đôi tay chai sạn.',
      '“Ta là Aldric. Triều đình gọi ta lên Avelorn để khắc một tấm bia tưởng niệm thứ mười ba. Thế nhưng sáng nay mở túi đồ nghề ra, ta chẳng nhớ nổi cái tên nào đã được thuê để khắc lên đá... Chỉ nhớ mình đã từng khóc khi cầm đục.”'
    ]
  },

  npc_vesper: {
    variants: [
      {
        when: { flag: 'bell1_tolled' },
        speakerId: 'vesper',
        mood: 'haunted',
        lines: [
          'Vesper ngừng ngân nga, con mắt lành duy nhất hướng xuống nền đá:',
          '“Anh nghe thấy không? Trong tiếng chuông vừa rồi có giọng một cô gái... Cô ấy không gọi để giết chúng ta. Cô ấy đang dẫn đường cho những người bị quên tên.”'
        ]
      },
      {
        speakerId: 'vesper',
        mood: 'calm',
        lines: [
          'Cô gái mang băng che một bên mắt khẽ ngân một giai điệu cầu hồn trầm buồn.',
          '“Tôi là Vesper. Tôi hát cho những lễ tang không còn người khóc. Chiếc chuông dưới hầm đã rung từ trước khi trời tối — mỗi lần nó rung, có một cái tên lại rơi khỏi trí nhớ người sống.”'
        ]
      }
    ]
  },

  npc_orin: {
    variants: [
      {
        when: { clue: 'warm_bed' },
        speakerId: 'orin',
        mood: 'anxious',
        lines: [
          'Orin ôm chặt chiếc đèn lồng tắt ngúm, mắt đảo liên hồi:',
          '“Tôi là Orin, người đưa thư bị kẹt lại vì sương xám. Khoan đã — anh nói Phòng IV còn ấm ư? Không thể nào! Chiều nay tôi rõ ràng thấy một bóng áo choàng màu rượu vang đi vào đó... nhưng lúc tôi quay lại gọi ăn tối thì chẳng có ai, và chẳng ai nhớ có người đó từng đến!”'
        ]
      },
      {
        speakerId: 'orin',
        mood: 'anxious',
        lines: [
          '“Tôi chỉ là người giữ đèn lồng đưa thư tới tu viện thôi! Lẽ ra tôi đã quay về thị trấn trước hoàng hôn, nhưng cả khu rừng bỗng hóa xám và cổng chính tự đóng băng. Tôi không thuộc về nơi này!”'
        ]
      }
    ]
  },

  // === CHAPTER I CLIMAX: THE FIRST BELL ===
  climax_bell1: {
    speakerId: 'liora',
    mood: 'haunted',
    lines: [
      'BOONG————!',
      'Một hồi chuông đồng nặng nề, trầm đục dội thẳng lên từ dưới tấm lưới sắt giữa Đại Sảnh Nến — dù không một bàn tay nào chạm vào nó.',
      'Ngọn lửa trong lò sưởi tắt lịm. Cả Đại Sảnh chìm vào thứ ánh sáng xám lạnh như tro tàn. Tiếng thì thầm mơ hồ của Liora vang lên sát bên tai: “Đừng để ai gọi tên anh...”',
      'Trên bức tường phía bắc, bức chân dung Giám viện cổ rung nhẹ... rồi toàn bộ khuôn mặt sơn dầu tan chảy thành một khoảng xám trống rỗng.'
    ],
    effects: {
      triggerBell1: true
    }
  },

  chapter1_outro: {
    speakerId: 'eiren',
    mood: 'haunted',
    lines: [
      'Một tiếng chuông đã điểm. Còn mười hai tiếng nữa.',
      'Bức chân dung đã mất mặt. Chiếc giường ở Phòng IV đã nguội lạnh. Và trong tay tôi là bằng chứng cho thấy chính mình không phải kẻ ngoài cuộc vô tội.',
      'Đêm ở Tu Viện Avelorn mới chỉ thực sự bắt đầu.'
    ],
    effects: {
      setFlags: { chapter1_finished_prompted: true },
      completeChapter: true
    }
  }
};

const CHAPTER_1_DATA = {
  chapterNumber: 1,
  chapterTitle: 'Chương I — Người Không Tên',
  worldWidth: WORLD_WIDTH,
  worldHeight: WORLD_HEIGHT,
  start: { x: 88, y: 222, roomId: 'CELL' },
  rooms: ROOMS,
  registryTwelveNames: REGISTRY_TWELVE_NAMES,
  npcs: NPCS,
  interactables: INTERACTABLES,
  clues: CLUES,
  items: ITEMS,
  puzzles: PUZZLES,
  dialogues: DIALOGUES
};

if (typeof window !== 'undefined') window.CHAPTER_1_DATA = CHAPTER_1_DATA;
if (typeof module !== 'undefined' && module.exports) module.exports = { CHAPTER_1_DATA };
