'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import {
  ShoppingBag, Search, Plus, Minus, Trash2, Heart,
  X, Check, ShoppingCart, Calendar, ArrowRight, Pill, Info
} from 'lucide-react'
import styles from './store.module.css'

// Self-hosted medicine product photos (downloaded from Unsplash)
const MEDICINE_PHOTOS: Record<string, string> = {
  ayurvedic: '/images/medicines/ashwagandha.jpg',
  herbal: '/images/medicines/tulsi.jpg',
  supplement: '/images/medicines/supplements.jpg',
  yoga_kit: '/images/medicines/yoga_kit.jpg',
  default: '/images/medicines/herbs1.jpg',
}

function getProductPhoto(name: string): string {
  const lower = name.toLowerCase()
  if (lower.includes('ashwagandha')) return '/images/medicines/ashwagandha.jpg'
  if (lower.includes('triphala')) return '/images/medicines/triphala.jpg'
  if (lower.includes('brahmi')) return '/images/medicines/bottle1.jpg'
  if (lower.includes('neem') || lower.includes('tulsi')) return '/images/medicines/tulsi.jpg'
  if (lower.includes('chyawanprash')) return '/images/medicines/chyawanprash.jpg'
  if (lower.includes('moringa') || lower.includes('leaf')) return '/images/medicines/supplements.jpg'
  if (lower.includes('yoga mat')) return '/images/medicines/yoga_kit.jpg'
  if (lower.includes('turmeric') || lower.includes('golden milk')) return '/images/medicines/turmeric.jpg'
  if (lower.includes('vitamin') || lower.includes('drops')) return '/images/medicines/bottle2.jpg'
  if (lower.includes('pranayama')) return '/images/medicines/herbs2.jpg'
  return '/images/medicines/herbs1.jpg'
}

export default function MedicineStorePage() {
  const supabase = createClient()
  const { toast } = useToast()

  const [activeTab, setActiveTab] = useState<'browse' | 'cart' | 'orders'>('browse')
  const [loading, setLoading] = useState(false)
  const [user, setUser] = useState<any>(null)

  // Listings
  const [medicines, setMedicines] = useState<any[]>([])
  const [orders, setOrders] = useState<any[]>([])
  const [category, setCategory] = useState('all')
  const [search, setSearch] = useState('')

  // Cart & Wishlist
  const [cart, setCart] = useState<Record<string, { medicine: any, qty: number }>>({})
  const [wishlist, setWishlist] = useState<string[]>([])

  // Modal / Details
  const [selectedMedicine, setSelectedMedicine] = useState<any>(null)
  const [checkoutModal, setCheckoutModal] = useState(false)
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [notes, setNotes] = useState('')
  const [placingOrder, setPlacingOrder] = useState(false)

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        setUser(user)
        fetchData(user.id)
      }
    })

    // Load wishlist
    const savedWish = localStorage.getItem('niro_wishlist')
    if (savedWish) setWishlist(JSON.parse(savedWish))
  }, [])

  async function fetchData(userId: string) {
    setLoading(true)
    try {
      // 1. Fetch medicines
      const { data: medData } = await ((supabase as any).from as any)('medicines')
        .select('*')
        .eq('is_active', true)
      setMedicines(medData || [])

      // 2. Fetch orders
      const { data: ordData } = await ((supabase as any).from as any)('orders')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
      setOrders(ordData || [])
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  // Filter medicines
  const filteredMedicines = medicines.filter(m => {
    const matchesSearch = m.name.toLowerCase().includes(search.toLowerCase()) || m.description.toLowerCase().includes(search.toLowerCase())
    const matchesCategory = category === 'all' || m.category === category
    return matchesSearch && matchesCategory
  })

  // Wishlist toggle
  function handleToggleWishlist(id: string) {
    let nextWishlist = [...wishlist]
    if (wishlist.includes(id)) {
      nextWishlist = wishlist.filter(item => item !== id)
      toast('info', 'Removed from Wishlist', 'Item has been removed.')
    } else {
      nextWishlist.push(id)
      toast('success', 'Added to Wishlist', 'Item has been added to your wishlist.')
    }
    setWishlist(nextWishlist)
    localStorage.setItem('niro_wishlist', JSON.stringify(nextWishlist))
  }

  // Cart operations
  function handleAddToCart(med: any, quantity = 1) {
    const current = cart[med.id] ? cart[med.id].qty : 0
    setCart({
      ...cart,
      [med.id]: { medicine: med, qty: current + quantity }
    })
    toast('success', 'Added to Cart', `${med.name} added to cart.`)
  }

  function handleUpdateQty(id: string, delta: number) {
    if (!cart[id]) return
    const current = cart[id].qty
    const nextQty = current + delta
    if (nextQty <= 0) {
      const nextCart = { ...cart }
      delete nextCart[id]
      setCart(nextCart)
    } else {
      setCart({
        ...cart,
        [id]: { ...cart[id], qty: nextQty }
      })
    }
  }

  function handleRemoveItem(id: string) {
    const nextCart = { ...cart }
    delete nextCart[id]
    setCart(nextCart)
    toast('info', 'Item Removed', 'Item removed from cart.')
  }

  // Checkout
  const cartItemsArray = Object.values(cart)
  const cartCount = cartItemsArray.reduce((acc, curr) => acc + curr.qty, 0)
  const subtotal = cartItemsArray.reduce((acc, curr) => acc + curr.qty * curr.medicine.price, 0)
  const deliveryFee = 0 // Free shipping
  const totalAmount = subtotal + deliveryFee

  async function handlePlaceOrder() {
    if (!user || cartItemsArray.length === 0 || !deliveryAddress.trim()) {
      toast('error', 'Incomplete details', 'Please enter delivery address.')
      return
    }

    setPlacingOrder(true)
    try {
      const orderItems = cartItemsArray.map(({ medicine, qty }) => ({
        medicine_id: medicine.id,
        name: medicine.name,
        quantity: qty,
        price: medicine.price,
        unit: medicine.unit
      }))

      const { error } = await ((supabase as any).from('orders') as any).insert({
        user_id: user.id,
        items: orderItems,
        total_amount: totalAmount,
        status: 'placed',
        delivery_address: deliveryAddress,
        notes: notes
      })

      if (error) throw error

      toast('success', 'Order Placed!', 'Your order has been submitted successfully.')
      setCart({})
      setCheckoutModal(false)
      setActiveTab('orders')
      fetchData(user.id)
    } catch (e: any) {
      toast('error', 'Order Failed', e.message)
    } finally {
      setPlacingOrder(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Medicine Store</h2>
        <p className="page-subtitle">Shop Ayurvedic formulations, organic supplements, and wellness kits.</p>
      </div>

      <div className={styles.tabs}>
        <button
          className={`${styles.tab} ${activeTab === 'browse' ? styles.active : ''}`}
          onClick={() => setActiveTab('browse')}
        >
          Browse Products
        </button>
        <button
          className={`${styles.tab} ${activeTab === 'cart' ? styles.active : ''}`}
          onClick={() => setActiveTab('cart')}
        >
          <ShoppingCart size={16} /> Cart
          {cartCount > 0 && <span className={styles.cartBadge}>{cartCount}</span>}
        </button>
        <button
          className={`${styles.tab} ${activeTab === 'orders' ? styles.active : ''}`}
          onClick={() => setActiveTab('orders')}
        >
          My Orders ({orders.length})
        </button>
      </div>

      {activeTab === 'browse' && (
        <>
          {/* Category Chips scroll */}
          <div className={styles.categoryBar}>
            {[
              { id: 'all', label: 'All Products' },
              { id: 'ayurvedic', label: 'Ayurvedic Remedies' },
              { id: 'herbal', label: 'Herbal & Skin' },
              { id: 'supplement', label: 'Supplements' },
              { id: 'yoga_kit', label: 'Yoga Kits' }
            ].map(chip => (
              <button
                key={chip.id}
                className={`${styles.chip} ${category === chip.id ? styles.active : ''}`}
                onClick={() => setCategory(chip.id)}
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Search bar */}
          <div className={styles.searchBar}>
            <div className="input-group" style={{ maxWidth: '480px' }}>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  className="input"
                  placeholder="Search products..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  style={{ paddingLeft: '40px' }}
                />
                <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-light)' }} />
              </div>
            </div>
          </div>

          {/* Listings */}
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
              <span className="spinner" />
            </div>
          ) : (
            <div>
              {filteredMedicines.length === 0 && (
                <div className="empty-state">
                  <p className="empty-state-title">No products found</p>
                  <p className="empty-state-text">Check back later for restock or try adjusting your search terms.</p>
                </div>
              )}

              <div className={styles.productGrid}>
                {filteredMedicines.map((med) => {
                  const isWish = wishlist.includes(med.id)
                  const isLow = med.stock_quantity < 10
                  const photoSrc = getProductPhoto(med.name)

                  return (
                    <div key={med.id} className={styles.productCard}>
                      <button
                        className={`${styles.wishlistBtn} ${isWish ? styles.active : ''}`}
                        onClick={() => handleToggleWishlist(med.id)}
                        aria-label="Add to wishlist"
                      >
                        <Heart size={16} fill={isWish ? 'currentColor' : 'none'} />
                      </button>

                      <div className={styles.iconWrapper} onClick={() => setSelectedMedicine(med)} style={{ cursor: 'pointer', padding: 0, overflow: 'hidden', background: 'transparent' }}>
                        <img
                          src={photoSrc}
                          alt={med.name}
                          style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '12px' }}
                          onError={(e) => {
                            e.currentTarget.style.display = 'none'
                          }}
                        />
                      </div>

                      <div className={styles.productMeta} onClick={() => setSelectedMedicine(med)} style={{ cursor: 'pointer' }}>
                        <span className={styles.productCategory}>{med.category}</span>
                        <h4 className={styles.productName}>{med.name}</h4>
                        <p className={styles.productDesc}>{med.description}</p>
                      </div>

                      <div className={styles.priceRow}>
                        <div>
                          <div className={styles.price}>₹{med.price}</div>
                          <span className={styles.unit}>{med.unit}</span>
                        </div>
                        <span className={`${styles.stockBadge} ${isLow ? styles.low : styles.in}`}>
                          {isLow ? 'Low Stock' : 'In Stock'}
                        </span>
                      </div>

                      <button className="btn btn-accent btn-sm" onClick={() => handleAddToCart(med)}>
                        Add to Cart
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </>
      )}

      {/* Cart View Tab */}
      {activeTab === 'cart' && (
        <div>
          {cartItemsArray.length === 0 ? (
            <div className="card">
              <div className="card-body">
                <div className="empty-state">
                  <ShoppingBag size={48} className="empty-state-icon" />
                  <p className="empty-state-title">Your cart is empty</p>
                  <p className="empty-state-text">Add Ayurvedic products and wellness kits to get started.</p>
                  <button className="btn btn-primary" onClick={() => setActiveTab('browse')}>Browse products</button>
                </div>
              </div>
            </div>
          ) : (
            <div className={styles.checkoutLayout}>
              {/* Cart List */}
              <div className="card">
                <div className="card-header"><span className="card-title">Shopping Cart ({cartCount})</span></div>
                <div className="card-body">
                  {cartItemsArray.map(({ medicine, qty }) => (
                    <div key={medicine.id} className={styles.cartItem}>
                      <div style={{ width: '40px', height: '40px', background: 'var(--color-primary-light)', color: 'var(--color-primary)', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Pill size={20} />
                      </div>
                      <div className={styles.cartItemInfo}>
                        <div className={styles.cartItemName}>{medicine.name}</div>
                        <span style={{ fontSize: '0.75rem', color: 'var(--color-text-light)' }}>Unit: {medicine.unit}</span>
                      </div>

                      {/* Stepper */}
                      <div className={styles.qtyStepper}>
                        <button className={styles.qtyBtn} onClick={() => handleUpdateQty(medicine.id, -1)}><Minus size={12} /></button>
                        <input className={styles.qtyInput} type="text" readOnly value={qty} />
                        <button className={styles.qtyBtn} onClick={() => handleUpdateQty(medicine.id, 1)}><Plus size={12} /></button>
                      </div>

                      <div style={{ width: '80px', textAlign: 'right', fontWeight: 600 }}>
                        ₹{medicine.price * qty}
                      </div>

                      <button className="btn btn-ghost btn-sm" style={{ color: '#C0392B' }} onClick={() => handleRemoveItem(medicine.id)}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Summary */}
              <div className="card" style={{ height: 'fit-content' }}>
                <div className="card-header"><span className="card-title">Order Summary</span></div>
                <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                    <span className="text-muted">Subtotal</span>
                    <span>₹{subtotal}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                    <span className="text-muted">Delivery</span>
                    <span className="text-success" style={{ color: 'var(--color-success)', fontWeight: 600 }}>Free</span>
                  </div>
                  <div className="divider" style={{ margin: 0 }} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '1.0625rem' }}>
                    <span>Total</span>
                    <span style={{ color: 'var(--color-primary-dark)' }}>₹{totalAmount}</span>
                  </div>
                  <button className="btn btn-accent" style={{ marginTop: '10px' }} onClick={() => setCheckoutModal(true)}>
                    Proceed to Checkout
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Orders Tab */}
      {activeTab === 'orders' && (
        <div className="card">
          <div className="card-header"><span className="card-title">My Purchase History</span></div>
          <div className="card-body">
            {orders.length === 0 ? (
              <div className="empty-state">
                <Calendar size={48} className="empty-state-icon" />
                <p className="empty-state-title">No orders placed yet</p>
                <p className="empty-state-text">Your medicine order history will show up here.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {orders.map(order => (
                  <div key={order.id} style={{
                    padding: '16px',
                    border: '1.5px solid var(--color-border-light)',
                    borderRadius: 'var(--radius-lg)',
                    background: 'var(--color-surface)',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px' }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.9375rem' }}>Order #{order.id.substring(0, 8).toUpperCase()}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--color-text-light)', marginTop: '2px' }}>
                          Placed on: {new Date(order.created_at).toLocaleDateString()}
                        </div>
                      </div>
                      <span className={`badge ${order.status === 'delivered' ? 'badge-success' : 'badge-info'}`}>
                        {order.status}
                      </span>
                    </div>

                    <div className="divider" style={{ margin: '12px 0' }} />

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {order.items.map((item: any, idx: number) => (
                        <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>
                          <span>{item.name} x {item.quantity}</span>
                          <span>₹{item.price * item.quantity}</span>
                        </div>
                      ))}
                    </div>

                    <div className="divider" style={{ margin: '12px 0' }} />

                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, fontSize: '0.875rem' }}>
                      <span>Shipping Address: {order.delivery_address}</span>
                      <span style={{ color: 'var(--color-primary-dark)', fontWeight: 700 }}>Total: ₹{order.total_amount}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {checkoutModal && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: '500px' }}>
            <div className={styles.modalHeader}>
              <h3 className="card-title">Confirm Delivery</h3>
              <button onClick={() => setCheckoutModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <div className={styles.modalBody}>
              <div className="input-group" style={{ marginBottom: '16px' }}>
                <label className="input-label">Delivery Address</label>
                <textarea
                  className="textarea"
                  rows={3}
                  placeholder="Enter full home address..."
                  value={deliveryAddress}
                  onChange={e => setDeliveryAddress(e.target.value)}
                />
              </div>

              <div className="input-group" style={{ marginBottom: '20px' }}>
                <label className="input-label">Special Delivery Instructions (optional)</label>
                <textarea
                  className="textarea"
                  rows={2}
                  placeholder="e.g. Leave at gate, call before delivery..."
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                />
              </div>

              <div style={{ background: 'var(--color-primary-light)', padding: '12px 16px', borderRadius: 'var(--radius-md)', display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                <span>Order Total</span>
                <strong style={{ color: 'var(--color-primary-dark)' }}>₹{totalAmount}</strong>
              </div>
            </div>

            <div className={styles.modalFooter}>
              <button className="btn btn-ghost" onClick={() => setCheckoutModal(false)}>Cancel</button>
              <button
                className="btn btn-accent"
                disabled={placingOrder || !deliveryAddress.trim()}
                onClick={handlePlaceOrder}
              >
                {placingOrder ? 'Processing...' : 'Place Order'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedMedicine && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: '540px' }}>
            <div className={styles.modalHeader}>
              <h3 className="card-title">{selectedMedicine.name}</h3>
              <button onClick={() => setSelectedMedicine(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <div className={styles.modalBody} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                <div style={{ width: '80px', height: '80px', background: 'transparent', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                  <img
                    src={getProductPhoto(selectedMedicine.name)}
                    alt={selectedMedicine.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'var(--radius-md)' }}
                  />
                </div>
                <div>
                  <span className={styles.productCategory}>{selectedMedicine.category}</span>
                  <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-text)' }}>₹{selectedMedicine.price}</div>
                  <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-light)' }}>Unit: {selectedMedicine.unit}</span>
                </div>
              </div>

              <div>
                <h4 style={{ fontWeight: 600, fontSize: '0.875rem', marginBottom: '4px' }}>Description</h4>
                <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)', lineHeight: 1.5 }}>{selectedMedicine.description}</p>
              </div>

              <div>
                <h4 style={{ fontWeight: 600, fontSize: '0.875rem', marginBottom: '4px' }}>Benefits</h4>
                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '4px', paddingLeft: 0 }}>
                  {selectedMedicine.benefits?.map((b: string, i: number) => (
                    <li key={i} style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>✓ {b}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 style={{ fontWeight: 600, fontSize: '0.875rem', marginBottom: '4px' }}>Key Ingredients</h4>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {selectedMedicine.ingredients?.map((ing: string, i: number) => (
                    <span key={i} style={{ fontSize: '0.75rem', background: 'var(--color-surface-2)', padding: '2px 8px', borderRadius: 'var(--radius-full)' }}>{ing}</span>
                  ))}
                </div>
              </div>
            </div>
            <div className={styles.modalFooter}>
              <button className="btn btn-outline" onClick={() => handleToggleWishlist(selectedMedicine.id)}>
                <Heart size={14} style={{ marginRight: 6 }} /> Wishlist
              </button>
              <button className="btn btn-accent" onClick={() => { handleAddToCart(selectedMedicine); setSelectedMedicine(null); }}>
                Add to Cart
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
