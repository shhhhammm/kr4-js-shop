// Учебный товар для первых расчётов в КР №4.
const product = {
  id: 1,
  title: 'Беспроводная мышь',
  category: 'peripherals',
  price: 1290,
  discountPercent: 10,
  rating: 4.7,
  isAvailable: true,
};

// Общий массив товаров для каталога, категории и главной страницы.
const products = [
  {
    "id": 1,
    "title": "Беспроводная мышь",
    "category": "peripherals",
    "categoryTitle": "Периферия",
    "price": 1000,
    "description": "Тихие кнопки, три режима чувствительности и USB-приёмник для ноутбука.",
    "image": {
      "src": "images/mouse.webp",
      "width": "800",
      "height": "600",
      "alt": "Чёрная беспроводная компьютерная мышь",
      "srcset": "images/mouse-400.webp 400w, images/mouse.webp 800w",
      "sizes": "(min-width: 1200px) 350px, (min-width: 768px) 45vw, 90vw"
    },
    "badge": "Хит",
    "modifier": "product-card--featured",
    "url": "product.html"
  },
  {
    "id": 2,
    "title": "Компактная клавиатура",
    "category": "peripherals",
    "categoryTitle": "Периферия",
    "price": 1500,
    "description": "Проводная клавиатура с русской раскладкой и компактным корпусом.",
    "image": {
      "src": "images/keyboard.webp",
      "width": "800",
      "height": "450",
      "alt": "Компактная чёрная клавиатура"
    },
    "badge": "Новинка",
    "modifier": "product-card--new"
  },
  {
    "id": 3,
    "title": "Наушники с микрофоном",
    "category": "audio",
    "categoryTitle": "Аудио",
    "price": 2000,
    "description": "Полноразмерная гарнитура для занятий, звонков и любимой музыки.",
    "image": {
      "src": "images/headphones.webp",
      "width": "800",
      "height": "450",
      "alt": "Полноразмерные наушники с микрофоном"
    },
    "badge": "−20%",
    "modifier": "product-card--discount",
    "oldPrice": 2500
  },
  {
    "id": 4,
    "title": "Коврик для мыши",
    "category": "peripherals",
    "categoryTitle": "Периферия",
    "price": 450,
    "description": "Тканевая поверхность 30 × 25 см и нескользящее резиновое основание.",
    "image": {
      "src": "images/mousepad.webp",
      "width": "800",
      "height": "554",
      "alt": "Прямоугольный коврик под компьютерной мышью"
    }
  },
  {
    "id": 5,
    "title": "Веб-камера Full HD",
    "category": "peripherals",
    "categoryTitle": "Периферия",
    "price": 3200,
    "description": "Видео 1080p, встроенный микрофон и крепление на монитор.",
    "image": {
      "src": "images/webcam.webp",
      "width": "681",
      "height": "600",
      "alt": "Веб-камера на креплении для монитора"
    },
    "badge": "Новинка",
    "modifier": "product-card--new"
  },
  {
    "id": 6,
    "title": "USB-разветвитель",
    "category": "peripherals",
    "categoryTitle": "Периферия",
    "price": 1800,
    "description": "Четыре USB-порта для подключения периферии к одному разъёму.",
    "image": {
      "src": "images/usb-hub.webp",
      "width": "800",
      "height": "600",
      "alt": "USB-разветвитель для подключения периферии"
    }
  },
  {
    "id": 7,
    "title": "Портативная колонка",
    "category": "audio",
    "categoryTitle": "Аудио",
    "price": 2400,
    "description": "Компактная Bluetooth-колонка с аккумулятором для музыки и подкастов.",
    "image": {
      "src": "images/speaker.webp",
      "width": "800",
      "height": "236",
      "alt": "Чёрная портативная Bluetooth-колонка"
    },
    "badge": "Хит",
    "modifier": "product-card--featured"
  },
  {
    "id": 8,
    "title": "Настольный микрофон",
    "category": "audio",
    "categoryTitle": "Аудио",
    "price": 3900,
    "description": "USB-микрофон с подставкой и кнопкой отключения звука.",
    "image": {
      "src": "images/microphone.webp",
      "width": "450",
      "height": "600",
      "alt": "Настольный USB-микрофон на подставке"
    }
  },
  {
    "id": 9,
    "title": "Подставка для ноутбука",
    "category": "workspace",
    "categoryTitle": "Рабочее место",
    "price": 2100,
    "description": "Складная подставка с регулировкой наклона и мягкими накладками.",
    "image": {
      "src": "images/laptop-stand.webp",
      "width": "450",
      "height": "600",
      "alt": "Складная металлическая подставка для ноутбука"
    },
    "badge": "Новинка",
    "modifier": "product-card--new"
  },
  {
    "id": 10,
    "title": "Настольная лампа",
    "category": "workspace",
    "categoryTitle": "Рабочее место",
    "price": 1700,
    "description": "Три режима освещения и гибкая ножка для удобной работы за столом.",
    "image": {
      "src": "images/lamp.webp",
      "width": "400",
      "height": "600",
      "alt": "Настольная лампа"
    },
    "badge": "−15%",
    "modifier": "product-card--discount",
    "oldPrice": 2000
  },
  {
    "id": 11,
    "title": "Органайзер для стола",
    "category": "workspace",
    "categoryTitle": "Рабочее место",
    "price": 650,
    "description": "Отделения для ручек, заметок и мелочей, которые хочется держать под рукой.",
    "image": {
      "src": "images/organizer.webp",
      "width": "450",
      "height": "600",
      "alt": "Настольный органайзер с отделениями для ручек"
    }
  },
  {
    "id": 12,
    "title": "Подставка под запястья",
    "category": "workspace",
    "categoryTitle": "Рабочее место",
    "price": 800,
    "description": "Мягкая опора перед клавиатурой с нескользящим основанием.",
    "image": {
      "src": "images/wrist-rest.webp",
      "width": "800",
      "height": "600",
      "alt": "Подставка под запястья перед клавиатурой"
    }
  }
];
