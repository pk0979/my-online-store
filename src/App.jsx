import React, { useState, useMemo, useEffect } from 'react';
import { 
  ShoppingCart, 
  Search, 
  Menu, 
  X, 
  ArrowLeft, 
  Star, 
  CreditCard, 
  Truck, 
  ShieldCheck,
  CheckCircle,
  Loader2,
  PlusCircle,
  Shield,
  Check,
  Trash2,
  Lock,
  LogOut,
  Tag,
  Package,
  ClipboardList,
  Clock,
  AlertTriangle
} from 'lucide-react';

// --- FIREBASE IMPORTS ---
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, doc, setDoc, addDoc, onSnapshot, updateDoc, deleteDoc } from 'firebase/firestore';

// ==========================================
// CẤU HÌNH FIREBASE
// ==========================================
let app, auth, db;
let firebaseConfig = {};

try {
  if (typeof __firebase_config !== 'undefined') {
    firebaseConfig = JSON.parse(__firebase_config);
  } else {
    // Cấu hình Firebase thực tế của bạn
    firebaseConfig = {
      apiKey: "AIzaSyCFYOUbcWPBmPi6Q1e7wpI91HfsjlJOpAI",
      authDomain: "app-ban-hang-online-8ae69.firebaseapp.com",
      projectId: "app-ban-hang-online-8ae69",
      storageBucket: "app-ban-hang-online-8ae69.firebasestorage.app",
      messagingSenderId: "462688254386",
      appId: "1:462688254386:web:07d7e96d41cbc69ef54cab",
      measurementId: "G-7T6SGLPXE0"
    };
  }
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
} catch (e) {
  console.error("Lỗi khởi tạo Firebase:", e);
}

const appId = typeof __app_id !== 'undefined' ? __app_id : 'cua-hang-cua-toi';

// --- DỮ LIỆU MẶC ĐỊNH (Khởi tạo lần đầu) ---
const DEFAULT_CATEGORIES = ['Công nghệ', 'Thời trang', 'Phụ kiện'];

const INITIAL_PRODUCTS = [
  {
    id: 1,
    name: 'MacBook Pro M3 14-inch',
    price: 39990000,
    category: 'Công nghệ',
    image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&q=80&w=800',
    description: 'Chiếc laptop mạnh mẽ nhất dành cho giới chuyên nghiệp với chip M3 Pro, màn hình Liquid Retina XDR tuyệt đẹp và thời lượng pin đáng kinh ngạc.',
    rating: 4.9,
    reviews: 128,
    status: 'approved'
  },
  {
    id: 2,
    name: 'Tai nghe Sony WH-1000XM5',
    price: 7990000,
    category: 'Công nghệ',
    image: 'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&q=80&w=800',
    description: 'Tai nghe chống ồn đỉnh cao thế hệ mới từ Sony. Âm thanh Hi-Res, thiết kế sang trọng và thoải mái đeo cả ngày dài.',
    rating: 4.8,
    reviews: 256,
    status: 'approved'
  },
  {
    id: 3,
    name: 'Áo thun Cotton Basic Dáng Rộng',
    price: 250000,
    category: 'Thời trang',
    image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&q=80&w=800',
    description: 'Áo thun 100% cotton thoáng mát, form oversize hiện đại, phù hợp cho mọi hoạt động hàng ngày.',
    rating: 4.5,
    reviews: 89,
    status: 'approved'
  },
  {
    id: 4,
    name: 'Giày Thể Thao Nike Air Force 1',
    price: 2950000,
    category: 'Thời trang',
    image: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&q=80&w=800',
    description: 'Huyền thoại đường phố không bao giờ lỗi mốt. Dễ dàng phối với mọi loại trang phục.',
    rating: 4.7,
    reviews: 512,
    status: 'approved'
  }
];

// Hàm format tiền tệ VNĐ
const formatPrice = (price) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
};

export default function App() {
  // --- STATE QUẢN LÝ GIAO DIỆN ---
  const [currentView, setCurrentView] = useState('home'); 
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [cart, setCart] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tất cả');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  // --- STATE DỮ LIỆU ---
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [user, setUser] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [permissionError, setPermissionError] = useState(false); // STATE XỬ LÝ LỖI PHÂN QUYỀN

  // Phân loại sản phẩm
  const pendingProducts = useMemo(() => products.filter(p => p.status === 'pending'), [products]);
  const visibleProducts = useMemo(() => products.filter(p => p.status !== 'pending'), [products]);

  // --- 1. KHỞI TẠO USER ---
  useEffect(() => {
    if (!auth) return;
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error("Lỗi Auth, nhưng ứng dụng vẫn sẽ tiếp tục tải:", error);
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => setUser(currentUser));
    return () => unsubscribe();
  }, []);

  // --- 2. ĐỌC DỮ LIỆU TỪ FIREBASE THỜI GIAN THỰC ---
  useEffect(() => {
    if (!db) {
      setIsLoading(false);
      return;
    }

    // Hàm xử lý lỗi Permission Denied từ Firebase
    const handleFirestoreError = (error) => {
      console.error("Firestore Error:", error);
      if (error.code === 'permission-denied') {
        setPermissionError(true);
      }
      setIsLoading(false);
    };

    // Đọc danh mục
    const categoriesRef = doc(db, 'artifacts', appId, 'public', 'data', 'store_settings', 'categories');
    const unsubCategories = onSnapshot(categoriesRef, (docSnap) => {
      if (docSnap.exists() && docSnap.data().list) {
        setCategories(docSnap.data().list);
      } else {
        setDoc(categoriesRef, { list: DEFAULT_CATEGORIES }).catch(handleFirestoreError);
        setCategories(DEFAULT_CATEGORIES);
      }
    }, handleFirestoreError);

    // Đọc sản phẩm
    const productsRef = collection(db, 'artifacts', appId, 'public', 'data', 'products');
    const unsubProducts = onSnapshot(productsRef, async (snapshot) => {
      if (snapshot.empty) {
        try {
          for (const p of INITIAL_PRODUCTS) {
            await setDoc(doc(productsRef, p.id.toString()), p);
          }
        } catch (err) {
          console.error("Mồi dữ liệu thất bại", err);
          if (err.code === 'permission-denied') setPermissionError(true);
          setProducts(INITIAL_PRODUCTS); 
        } finally {
          setIsLoading(false);
        }
      } else {
        const loadedProducts = [];
        snapshot.forEach(doc => {
          loadedProducts.push({ 
            ...doc.data(), 
            id: isNaN(Number(doc.id)) ? doc.id : Number(doc.id) 
          });
        });
        loadedProducts.sort((a, b) => b.id - a.id); 
        setProducts(loadedProducts);
        setIsLoading(false);
      }
    }, handleFirestoreError);

    // Đọc đơn hàng
    const ordersRef = collection(db, 'artifacts', appId, 'public', 'data', 'orders');
    const unsubOrders = onSnapshot(ordersRef, (snapshot) => {
      const loadedOrders = [];
      snapshot.forEach(doc => {
        loadedOrders.push({ id: doc.id, ...doc.data() });
      });
      loadedOrders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setOrders(loadedOrders);
    }, handleFirestoreError);

    return () => {
      unsubCategories();
      unsubProducts();
      unsubOrders();
    };
  }, [user]);

  // Giải pháp dự phòng: Tắt loading nếu treo
  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 5000);
    return () => clearTimeout(timer);
  }, []);

  // --- LOGIC GIỎ HÀNG ---
  const addToCart = (product) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find((item) => item.id === product.id);
      if (existingItem) {
        return prevCart.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prevCart, { ...product, quantity: 1 }];
    });
  };

  const updateCartQuantity = (productId, delta) => {
    setCart((prevCart) => prevCart.map((item) => {
      if (item.id === productId) {
        const newQuantity = item.quantity + delta;
        return newQuantity > 0 ? { ...item, quantity: newQuantity } : item;
      }
      return item;
    }).filter(item => item.quantity > 0));
  };

  const removeFromCart = (productId) => {
    setCart(prevCart => prevCart.filter(item => item.id !== productId));
  };

  const cartTotal = useMemo(() => cart.reduce((total, item) => total + item.price * item.quantity, 0), [cart]);
  const cartItemCount = useMemo(() => cart.reduce((count, item) => count + item.quantity, 0), [cart]);

  // Lọc sản phẩm
  const filteredProducts = useMemo(() => {
    return visibleProducts.filter(product => {
      const matchesCategory = selectedCategory === 'Tất cả' || product.category === selectedCategory;
      const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [selectedCategory, searchQuery, visibleProducts]);

  const navigateTo = (view, product = null) => {
    setCurrentView(view);
    if (product) setSelectedProduct(product);
    window.scrollTo(0, 0);
    setIsMobileMenuOpen(false);
  };

  // --- XỬ LÝ ĐẶT HÀNG ---
  const handleCheckout = async (e) => {
    e.preventDefault();
    setIsPlacingOrder(true);
    const formData = new FormData(e.target);
    const orderData = {
      userId: user?.uid || 'khach_vang_lai_' + Date.now(), 
      items: cart,
      total: cartTotal,
      customerInfo: {
        name: formData.get('customerName'),
        phone: formData.get('customerPhone'),
        address: formData.get('customerAddress'),
        paymentMethod: formData.get('payment')
      },
      createdAt: new Date().toISOString(),
      status: 'pending' 
    };

    try {
      const ordersRef = collection(db, 'artifacts', appId, 'public', 'data', 'orders');
      await addDoc(ordersRef, orderData);
      setCart([]);
      setCurrentView('success');
    } catch (error) {
      console.error("Lỗi đặt hàng:", error);
      if (error.code === 'permission-denied') {
         alert("Lỗi: Không có quyền ghi vào Cơ sở dữ liệu! Vui lòng kiểm tra lại Rules Firebase.");
      } else {
         alert("Có lỗi xảy ra, vui lòng thử lại!");
      }
    } finally {
      setIsPlacingOrder(false);
    }
  };

  // ==========================================
  // CÁC COMPONENT GIAO DIỆN CON
  // ==========================================

  if (!app || !firebaseConfig.apiKey) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 text-red-600 p-4 text-center">
        <Shield className="h-16 w-16 mb-4 text-red-500" />
        <h1 className="text-2xl font-bold mb-2">Chưa cấu hình Firebase!</h1>
        <p className="text-gray-700 max-w-md">
          Vui lòng mở file <b>src/App.jsx</b> và kiểm tra lại cấu hình Firebase của bạn.
        </p>
      </div>
    );
  }

  // --- HIỂN THỊ LỖI PHÂN QUYỀN (PERMISSION DENIED) ---
  if (permissionError) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 text-red-600 p-6 text-center">
        <AlertTriangle className="h-16 w-16 mb-4 text-red-500 animate-pulse" />
        <h1 className="text-2xl font-bold mb-3 text-gray-900">Lỗi Truy Cập Cơ Sở Dữ Liệu</h1>
        <p className="text-gray-700 max-w-md mb-6 leading-relaxed">
          Ứng dụng của bạn đang bị chặn không thể đọc/ghi dữ liệu. Bạn cần mở khóa <b>Rules (Quy tắc)</b> trên Firebase.
        </p>
        <div className="bg-gray-900 text-gray-100 p-6 rounded-2xl w-full max-w-lg text-left shadow-xl overflow-x-auto text-sm font-mono leading-loose">
          <span className="text-green-400">rules_version</span> = <span className="text-yellow-300">'2'</span>;<br/>
          <span className="text-blue-400">service</span> cloud.firestore {'{'}<br/>
          &nbsp;&nbsp;<span className="text-blue-400">match</span> /databases/{'{database}'}/documents {'{'}<br/>
          &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-blue-400">match</span> /{'{document=**}'} {'{'}<br/>
          &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-green-400 font-bold">allow read, write: if true;</span><br/>
          &nbsp;&nbsp;&nbsp;&nbsp;{'}'}<br/>
          &nbsp;&nbsp;{'}'}<br/>
          {'}'}
        </div>
        <p className="text-gray-500 mt-6 text-sm">
          Hãy vào Firebase Console &gt; Firestore Database &gt; Tab "Rules", dán đoạn mã trên và bấm Publish. Sau đó tải lại trang này nhé!
        </p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 text-blue-600">
        <Loader2 className="h-12 w-12 animate-spin mb-4" />
        <p className="font-medium text-gray-600">Đang kết nối máy chủ...</p>
      </div>
    );
  }

  // 1. THANH ĐIỀU HƯỚNG
  const Navbar = () => (
    <nav className="bg-white shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center cursor-pointer" onClick={() => navigateTo('home')}>
            <ShoppingCart className="h-8 w-8 text-blue-600" />
            <span className="ml-2 text-xl font-bold text-gray-900 tracking-tight">My<span className="text-blue-600">Store</span></span>
          </div>

          <div className="hidden md:flex flex-1 max-w-xl px-8">
            <div className="relative w-full">
              <input
                type="text"
                placeholder="Tìm kiếm sản phẩm..."
                className="w-full bg-gray-100 rounded-full pl-10 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (currentView !== 'home') navigateTo('home');
                }}
              />
              <Search className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <button 
              onClick={() => {
                if (isAdminMode) {
                  setIsAdminMode(false);
                  navigateTo('home');
                } else {
                  navigateTo('adminLogin');
                }
              }}
              className={`hidden sm:flex items-center gap-1 px-3 py-2 rounded-full font-medium text-sm transition-colors ${isAdminMode ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
            >
              {isAdminMode ? <LogOut className="h-4 w-4" /> : <Shield className="h-4 w-4" />}
              <span>{isAdminMode ? 'Thoát Admin' : 'Admin'}</span>
            </button>

            {isAdminMode ? (
              <button onClick={() => navigateTo('admin')} className="relative flex items-center gap-1 sm:gap-2 bg-purple-600 text-white px-3 sm:px-4 py-2 rounded-full font-medium hover:bg-purple-700 transition-colors">
                <ShieldCheck className="h-5 w-5" />
                <span className="hidden sm:inline">Quản Trị</span>
                {pendingProducts.length > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white border-2 border-white">
                    {pendingProducts.length}
                  </span>
                )}
              </button>
            ) : (
              <>
                <button onClick={() => navigateTo('myOrders')} className="hidden sm:flex items-center gap-1 px-3 py-2 text-gray-600 hover:text-blue-600 font-medium text-sm transition-colors">
                  <Package className="h-5 w-5" />
                  <span>Đơn mua</span>
                </button>
                <button onClick={() => navigateTo('addProduct')} className="flex items-center gap-1 sm:gap-2 bg-blue-100 text-blue-700 px-3 sm:px-4 py-2 rounded-full font-medium hover:bg-blue-200 transition-colors">
                  <PlusCircle className="h-5 w-5" />
                  <span className="hidden sm:inline">Đăng bán</span>
                </button>
              </>
            )}

            <button onClick={() => navigateTo('cart')} className="relative p-2 text-gray-600 hover:text-blue-600 transition-colors">
              <ShoppingCart className="h-6 w-6" />
              {cartItemCount > 0 && (
                <span className="absolute top-0 right-0 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white transform translate-x-1/4 -translate-y-1/4 bg-red-500 rounded-full">
                  {cartItemCount}
                </span>
              )}
            </button>
            <button className="md:hidden p-2 text-gray-600" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
              {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {isMobileMenuOpen && (
          <div className="md:hidden pb-4">
            <div className="relative w-full">
              <input type="text" placeholder="Tìm kiếm..." className="w-full bg-gray-100 rounded-full pl-10 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); if (currentView !== 'home') navigateTo('home'); }} />
              <Search className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
            </div>
            <div className="mt-4 flex flex-col gap-2">
               <button onClick={() => navigateTo('myOrders')} className="flex items-center justify-center gap-2 bg-gray-100 px-4 py-2 rounded-full">Đơn hàng của tôi</button>
               <button onClick={() => navigateTo('adminLogin')} className="flex items-center justify-center gap-2 bg-gray-100 px-4 py-2 rounded-full">Dành cho Admin</button>
            </div>
          </div>
        )}
      </div>
    </nav>
  );

  // 2. TRANG CHỦ
  const HomeView = () => (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-in fade-in duration-500">
      {!searchQuery && (
        <div className="relative rounded-2xl overflow-hidden bg-blue-600 mb-10 h-64 sm:h-80 flex items-center shadow-lg">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-900/80 to-transparent z-10"></div>
          <img src="https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&q=80&w=2000" alt="Banner sale" className="absolute inset-0 w-full h-full object-cover mix-blend-overlay" />
          <div className="relative z-20 p-8 md:p-12 max-w-2xl text-white">
            <h1 className="text-4xl md:text-5xl font-extrabold mb-4 leading-tight">Siêu Sale Hôm Nay</h1>
            <p className="text-lg text-blue-100 mb-6">Giảm giá cực mạnh cho hàng ngàn sản phẩm. Mua ngay kẻo lỡ!</p>
          </div>
        </div>
      )}

      <div className="flex overflow-x-auto pb-4 mb-8 hide-scrollbar gap-3">
        {['Tất cả', ...categories].map(category => (
          <button
            key={category}
            onClick={() => setSelectedCategory(category)}
            className={`whitespace-nowrap px-5 py-2 rounded-full font-medium transition-colors ${selectedCategory === category ? 'bg-blue-600 text-white shadow-md' : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'}`}
          >
            {category}
          </button>
        ))}
      </div>

      <div className="mb-6 flex justify-between items-end">
        <h2 className="text-2xl font-bold text-gray-900">{searchQuery ? `Kết quả cho "${searchQuery}"` : 'Sản phẩm nổi bật'}</h2>
        <span className="text-gray-500 text-sm">{filteredProducts.length} sản phẩm</span>
      </div>

      {filteredProducts.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-300">
          <Search className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900">Không tìm thấy sản phẩm nào</h3>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredProducts.map(product => (
            <div key={product.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-xl transition-all duration-300 group cursor-pointer flex flex-col" onClick={() => navigateTo('product', product)}>
              <div className="relative pt-[100%] overflow-hidden bg-gray-50">
                <img src={product.image} alt={product.name} className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
              </div>
              <div className="p-5 flex flex-col flex-grow">
                <div className="text-xs font-medium text-blue-600 mb-1">{product.category}</div>
                <h3 className="text-gray-900 font-semibold mb-2 line-clamp-2 leading-tight group-hover:text-blue-600 transition-colors">{product.name}</h3>
                <div className="flex items-center mb-4">
                  <Star className="h-4 w-4 text-yellow-400 fill-current" />
                  <span className="text-sm text-gray-600 ml-1">{product.rating} ({product.reviews})</span>
                </div>
                <div className="mt-auto flex items-center justify-between">
                  <span className="text-lg font-bold text-red-600">{formatPrice(product.price)}</span>
                  <button onClick={(e) => { e.stopPropagation(); addToCart(product); }} className="p-2 bg-blue-50 text-blue-600 rounded-full hover:bg-blue-600 hover:text-white transition-colors">
                    <ShoppingCart className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  // 3. CHI TIẾT SẢN PHẨM
  const ProductDetailView = () => {
    if (!selectedProduct) return null;
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-in fade-in duration-300">
        <button onClick={() => navigateTo('home')} className="flex items-center text-gray-500 hover:text-blue-600 mb-6 transition-colors">
          <ArrowLeft className="h-5 w-5 mr-1" /> Quay lại
        </button>
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 p-6 md:p-10">
            <div className="relative rounded-2xl overflow-hidden bg-gray-50 aspect-square">
              <img src={selectedProduct.image} alt={selectedProduct.name} className="absolute inset-0 w-full h-full object-cover" />
            </div>
            <div className="flex flex-col justify-center">
              <div className="text-sm font-semibold text-blue-600 tracking-wider uppercase mb-2">{selectedProduct.category}</div>
              <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-4 leading-tight">{selectedProduct.name}</h1>
              <div className="flex items-center gap-4 mb-6">
                <div className="flex items-center bg-yellow-50 px-3 py-1 rounded-full">
                  <Star className="h-5 w-5 text-yellow-500 fill-current" />
                  <span className="ml-1 font-bold text-yellow-700">{selectedProduct.rating}</span>
                </div>
                <span className="text-gray-500">{selectedProduct.reviews} Đánh giá</span>
                <span className="text-green-600 font-medium">| Còn hàng</span>
              </div>
              <div className="text-3xl font-bold text-red-600 mb-6">{formatPrice(selectedProduct.price)}</div>
              <p className="text-gray-600 text-lg leading-relaxed mb-8">{selectedProduct.description}</p>
              <div className="flex gap-4">
                <button onClick={() => addToCart(selectedProduct)} className="flex-1 bg-blue-100 text-blue-700 py-4 px-6 rounded-xl font-bold text-lg hover:bg-blue-200 transition-colors flex justify-center items-center">
                  <ShoppingCart className="h-5 w-5 mr-2" /> Thêm vào giỏ
                </button>
                <button onClick={() => { addToCart(selectedProduct); navigateTo('checkout'); }} className="flex-1 bg-blue-600 text-white py-4 px-6 rounded-xl font-bold text-lg hover:bg-blue-700 transition-all">
                  Mua ngay
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // 4. GIỎ HÀNG
  const CartView = () => (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-in fade-in duration-300">
      <h1 className="text-3xl font-bold text-gray-900 mb-8 flex items-center">
        <ShoppingCart className="h-8 w-8 mr-3 text-blue-600" /> Giỏ hàng
      </h1>
      {cart.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-sm p-12 text-center">
          <ShoppingCart className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">Giỏ hàng trống</h2>
          <button onClick={() => navigateTo('home')} className="mt-6 bg-blue-600 text-white px-8 py-3 rounded-full font-bold hover:bg-blue-700">Tiếp tục mua sắm</button>
        </div>
      ) : (
        <div className="flex flex-col lg:flex-row gap-8">
          <div className="flex-grow space-y-4">
            {cart.map(item => (
              <div key={item.id} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4 relative">
                <img src={item.image} alt={item.name} className="w-24 h-24 object-cover rounded-xl bg-gray-50" />
                <div className="flex-grow">
                  <h3 className="font-semibold text-gray-900 line-clamp-2">{item.name}</h3>
                  <div className="text-red-600 font-bold mt-1">{formatPrice(item.price)}</div>
                  <div className="flex items-center gap-3 mt-3">
                    <div className="flex items-center bg-gray-100 rounded-lg">
                      <button onClick={() => updateCartQuantity(item.id, -1)} className="w-8 h-8 flex items-center justify-center">-</button>
                      <span className="w-8 text-center font-medium text-sm">{item.quantity}</span>
                      <button onClick={() => updateCartQuantity(item.id, 1)} className="w-8 h-8 flex items-center justify-center">+</button>
                    </div>
                    <button onClick={() => removeFromCart(item.id)} className="text-sm text-gray-400 hover:text-red-500">Xóa</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="lg:w-80 flex-shrink-0">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 sticky top-24">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Tóm tắt</h3>
              <div className="flex justify-between mb-4">
                <span>Tạm tính ({cartItemCount} SP):</span>
                <span className="font-medium text-gray-900">{formatPrice(cartTotal)}</span>
              </div>
              <div className="flex justify-between items-center mb-6 pt-4 border-t border-gray-100">
                <span className="font-bold text-gray-900">Tổng cộng:</span>
                <span className="text-2xl font-bold text-red-600">{formatPrice(cartTotal)}</span>
              </div>
              <button onClick={() => navigateTo('checkout')} className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700">Tiến hành thanh toán</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // 5. THANH TOÁN
  const CheckoutView = () => (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-in fade-in duration-300">
      <button onClick={() => navigateTo('cart')} className="flex items-center text-gray-500 hover:text-blue-600 mb-6">
        <ArrowLeft className="h-5 w-5 mr-1" /> Quay lại giỏ hàng
      </button>
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 bg-blue-50 border-b border-blue-100">
          <h1 className="text-2xl font-bold text-gray-900 flex items-center"><CreditCard className="h-6 w-6 mr-3 text-blue-600" /> Thông tin giao hàng</h1>
        </div>
        <form onSubmit={handleCheckout} className="p-6">
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div><label className="block text-sm font-medium mb-2">Họ và tên *</label><input name="customerName" required className="w-full px-4 py-3 rounded-xl border border-gray-300 outline-none focus:ring-2 focus:ring-blue-500" /></div>
              <div><label className="block text-sm font-medium mb-2">Số điện thoại *</label><input name="customerPhone" required type="tel" className="w-full px-4 py-3 rounded-xl border border-gray-300 outline-none focus:ring-2 focus:ring-blue-500" /></div>
            </div>
            <div><label className="block text-sm font-medium mb-2">Địa chỉ giao hàng *</label><textarea name="customerAddress" required rows="3" className="w-full px-4 py-3 rounded-xl border border-gray-300 outline-none focus:ring-2 focus:ring-blue-500"></textarea></div>
            <div className="border-t border-gray-200 pt-6">
              <h3 className="text-lg font-bold mb-4">Phương thức thanh toán</h3>
              <label className="flex items-center p-4 border border-blue-500 bg-blue-50 rounded-xl cursor-pointer">
                <input type="radio" name="payment" value="COD" defaultChecked className="h-4 w-4" />
                <span className="ml-3 font-medium">Thanh toán khi nhận hàng (COD)</span>
              </label>
            </div>
            <div className="border-t border-gray-200 pt-6 flex flex-col md:flex-row items-center justify-between">
              <div><div className="text-gray-500">Tổng thanh toán:</div><div className="text-3xl font-bold text-red-600">{formatPrice(cartTotal)}</div></div>
              <button type="submit" disabled={isPlacingOrder} className={`mt-4 md:mt-0 px-8 py-4 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 flex items-center ${isPlacingOrder ? 'opacity-70' : ''}`}>
                {isPlacingOrder ? <><Loader2 className="h-5 w-5 animate-spin mr-2" /> Đang xử lý...</> : 'Xác nhận đặt hàng'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );

  // 6. THÀNH CÔNG
  const SuccessView = () => (
    <div className="min-h-[70vh] flex flex-col items-center justify-center p-4 text-center animate-in zoom-in duration-500">
      <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mb-6"><CheckCircle className="h-12 w-12 text-green-500" /></div>
      <h1 className="text-3xl font-extrabold text-gray-900 mb-4">Thành công!</h1>
      <p className="text-lg text-gray-600 mb-8 max-w-md">Đơn hàng của bạn đã được ghi nhận. Cảm ơn bạn!</p>
      <div className="flex gap-4">
        <button onClick={() => navigateTo('myOrders')} className="bg-white border border-gray-300 text-gray-700 px-8 py-3 rounded-full font-bold hover:bg-gray-50">Xem đơn hàng</button>
        <button onClick={() => navigateTo('home')} className="bg-blue-600 text-white px-8 py-3 rounded-full font-bold hover:bg-blue-700">Trang chủ</button>
      </div>
    </div>
  );

  // 7. KHÁCH HÀNG - ĐƠN MUA
  const MyOrdersView = () => {
    const myOrders = orders.filter(o => o.userId === user?.uid);
    const getBadge = (status) => {
      switch(status) {
        case 'pending': return <span className="bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-xs font-bold">Chờ xử lý</span>;
        case 'shipping': return <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-bold">Đang giao</span>;
        case 'completed': return <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold">Đã giao</span>;
        case 'cancelled': return <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-xs font-bold">Đã hủy</span>;
        default: return null;
      }
    };

    return (
      <div className="max-w-5xl mx-auto px-4 py-8 animate-in fade-in duration-300">
        <h1 className="text-3xl font-bold text-gray-900 mb-8 flex items-center"><Package className="h-8 w-8 mr-3 text-blue-600" /> Đơn mua của tôi</h1>
        {myOrders.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border"><p>Chưa có đơn hàng nào.</p></div>
        ) : (
          <div className="space-y-6">
            {myOrders.map(order => (
              <div key={order.id} className="bg-white rounded-2xl shadow-sm border p-6">
                <div className="flex justify-between items-center border-b pb-4 mb-4">
                  <div>Mã đơn: <span className="font-bold">{order.id.slice(0, 8).toUpperCase()}</span></div>
                  {getBadge(order.status)}
                </div>
                {order.items.map(item => (
                  <div key={item.id} className="flex justify-between py-2"><p>{item.quantity}x {item.name}</p><p className="font-bold">{formatPrice(item.price * item.quantity)}</p></div>
                ))}
                <div className="text-right mt-4 pt-4 border-t font-bold text-xl text-red-600">Tổng: {formatPrice(order.total)}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // 8. ĐĂNG SẢN PHẨM & WEBHOOK
  const AddProductView = () => {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);

    const handleAddProduct = async (e) => {
      e.preventDefault();
      setIsSubmitting(true);
      const formData = new FormData(e.target);
      const newId = Date.now(); 
      const newProduct = {
        id: newId, name: formData.get('name'), price: Number(formData.get('price')),
        category: formData.get('category'), image: formData.get('image'),
        description: formData.get('description'), rating: 5.0, reviews: 0, status: 'pending'
      };

      try {
        await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'products', newId.toString()), newProduct);
        
        // --- GỬI WEBHOOK MAKE.COM Ở ĐÂY ---
        // await fetch('DÁN_LINK_WEBHOOK_CỦA_BẠN_VÀO_ĐÂY', {
        //   method: 'POST', headers: { 'Content-Type': 'application/json' },
        //   body: JSON.stringify({ message: `Có sản phẩm mới chờ duyệt: ${newProduct.name}` })
        // });

        setShowSuccess(true);
        setTimeout(() => navigateTo('home'), 2000);
      } catch (error) {
        console.error("Lỗi:", error);
        if (error.code === 'permission-denied') {
          alert("Lỗi: Không có quyền thêm sản phẩm. Vui lòng mở khoá Firebase Rules!");
        }
      } finally {
        setIsSubmitting(false);
      }
    };

    if (showSuccess) return <div className="text-center py-20"><CheckCircle className="h-16 w-16 text-green-500 mx-auto" /><h2 className="text-2xl font-bold mt-4">Đã gửi yêu cầu!</h2></div>;

    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="bg-white rounded-2xl shadow p-8 border">
          <h1 className="text-2xl font-bold mb-6 flex items-center"><PlusCircle className="mr-2 text-blue-600"/> Đăng bán sản phẩm</h1>
          <form onSubmit={handleAddProduct} className="space-y-6">
            <input name="name" required placeholder="Tên sản phẩm" className="w-full px-4 py-3 border rounded-xl" />
            <div className="flex gap-4">
              <input name="price" required type="number" placeholder="Giá bán" className="w-full px-4 py-3 border rounded-xl" />
              <select name="category" required className="w-full px-4 py-3 border rounded-xl bg-white">
                <option value="">-- Danh mục --</option>
                {categories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <input name="image" required type="url" placeholder="Link ảnh URL" className="w-full px-4 py-3 border rounded-xl" />
            <textarea name="description" required rows="4" placeholder="Mô tả chi tiết" className="w-full px-4 py-3 border rounded-xl"></textarea>
            <button type="submit" disabled={isSubmitting} className="w-full bg-blue-600 text-white py-4 rounded-xl font-bold hover:bg-blue-700">{isSubmitting ? 'Đang gửi...' : 'Đăng bán'}</button>
          </form>
        </div>
      </div>
    );
  };

  // 9. ADMIN - ĐĂNG NHẬP
  const AdminLoginView = () => {
    const [u, setU] = useState(''); const [p, setP] = useState(''); const [err, setErr] = useState('');
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <form onSubmit={(e) => { e.preventDefault(); if(u==='pk79' && p==='pk79123') { setIsAdminMode(true); navigateTo('admin'); } else setErr('Sai tài khoản!'); }} className="bg-white p-8 rounded-3xl shadow border">
          <Lock className="h-12 w-12 text-blue-600 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-center mb-6">Đăng Nhập Admin</h1>
          {err && <div className="text-red-500 text-center mb-4 text-sm">{err}</div>}
          <input required type="text" placeholder="Tài khoản" value={u} onChange={e=>setU(e.target.value)} className="w-full mb-4 px-4 py-3 border rounded-xl" />
          <input required type="password" placeholder="Mật khẩu" value={p} onChange={e=>setP(e.target.value)} className="w-full mb-6 px-4 py-3 border rounded-xl" />
          <button type="submit" className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold">Vào Quản Trị</button>
        </form>
      </div>
    );
  };

  // 10. ADMIN - BẢNG ĐIỀU KHIỂN
  const AdminView = () => {
    const [newCat, setNewCat] = useState('');
    if (!isAdminMode) return <HomeView />;

    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-8 flex items-center"><Shield className="mr-3 text-purple-600"/> Bảng Quản Trị Viên</h1>
        
        {/* Danh mục */}
        <div className="bg-white p-6 rounded-2xl border mb-8">
          <h2 className="text-xl font-bold mb-4 flex items-center"><Tag className="mr-2 text-blue-600"/> Quản lý Danh mục</h2>
          <form onSubmit={e => { e.preventDefault(); if(newCat.trim()) setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'store_settings', 'categories'), {list: [...categories, newCat.trim()]}, {merge: true}); setNewCat(''); }} className="flex gap-4 mb-4">
            <input value={newCat} onChange={e=>setNewCat(e.target.value)} placeholder="Tên danh mục mới..." className="flex-grow border px-4 py-2 rounded-xl" />
            <button type="submit" className="bg-blue-600 text-white px-6 rounded-xl font-bold">Thêm</button>
          </form>
          <div className="flex gap-2 flex-wrap">{categories.map(c => <span key={c} className="bg-gray-100 px-3 py-1 rounded-full flex items-center gap-2">{c} <X className="w-4 h-4 cursor-pointer hover:text-red-500" onClick={() => setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'store_settings', 'categories'), {list: categories.filter(cat => cat !== c)}, {merge: true})} /></span>)}</div>
        </div>

        {/* Duyệt sản phẩm */}
        <h2 className="text-xl font-bold mb-4">Duyệt Sản Phẩm Đăng Bán</h2>
        <div className="space-y-4 mb-8">
          {pendingProducts.length === 0 ? <div className="text-gray-500">Không có yêu cầu duyệt.</div> : pendingProducts.map(p => (
            <div key={p.id} className="bg-white p-4 rounded-xl border flex items-center gap-4">
              <img src={p.image} className="w-16 h-16 rounded-lg object-cover" />
              <div className="flex-grow"><h3 className="font-bold">{p.name}</h3><p className="text-red-600 font-bold">{formatPrice(p.price)}</p></div>
              <button onClick={() => updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'products', p.id.toString()), {status: 'approved'})} className="bg-green-500 text-white px-4 py-2 rounded-xl">Duyệt</button>
              <button onClick={() => deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'products', p.id.toString()))} className="bg-red-100 text-red-600 px-4 py-2 rounded-xl">Xóa</button>
            </div>
          ))}
        </div>

        {/* Quản lý đơn hàng */}
        <h2 className="text-xl font-bold mb-4">Đơn Hàng Khách Đặt</h2>
        <div className="bg-white rounded-2xl border overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b">
              <tr><th className="p-4">Ngày/Mã</th><th className="p-4">Khách hàng</th><th className="p-4">Món hàng</th><th className="p-4">Tổng thu</th><th className="p-4">Cập nhật Trạng thái</th></tr>
            </thead>
            <tbody className="divide-y">
              {orders.map(o => (
                <tr key={o.id}>
                  <td className="p-4"><div className="font-bold">{o.id.slice(0,6).toUpperCase()}</div><div className="text-xs text-gray-500">{new Date(o.createdAt).toLocaleDateString()}</div></td>
                  <td className="p-4"><div className="font-bold">{o.customerInfo?.name}</div><div className="text-sm">{o.customerInfo?.phone}</div><div className="text-xs text-gray-500 w-40 truncate">{o.customerInfo?.address}</div></td>
                  <td className="p-4 text-sm">{o.items.map(i => <div key={i.id}>{i.quantity}x {i.name}</div>)}</td>
                  <td className="p-4 font-bold text-red-600">{formatPrice(o.total)}</td>
                  <td className="p-4">
                    <select value={o.status} onChange={(e) => updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'orders', o.id), {status: e.target.value})} className="border p-2 rounded-xl text-sm font-bold bg-gray-50 outline-none">
                      <option value="pending">⏳ Chờ xử lý</option><option value="shipping">🚚 Đang giao</option><option value="completed">✅ Đã giao</option><option value="cancelled">❌ Đã hủy</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderView = () => {
    switch (currentView) {
      case 'home': return <HomeView />; case 'product': return <ProductDetailView />;
      case 'cart': return <CartView />; case 'checkout': return <CheckoutView />;
      case 'success': return <SuccessView />; case 'myOrders': return <MyOrdersView />;
      case 'addProduct': return <AddProductView />; case 'adminLogin': return <AdminLoginView />;
      case 'admin': return <AdminView />; default: return <HomeView />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900">
      <Navbar />
      <main>{renderView()}</main>
      <footer className="bg-white border-t mt-auto py-8 text-center text-gray-500 text-sm">
        &copy; {new Date().getFullYear()} Cửa Hàng Trực Tuyến. Được xây dựng bằng React & Firebase.
      </footer>
    </div>
  );
}