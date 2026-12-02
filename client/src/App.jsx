import React,{useState,useEffect} from 'react';import{Routes,Route,Link,Navigate,useNavigate,useParams,useLocation}from'react-router-dom';import{Utensils,MapPin,Star,Clock,Users,CalendarDays,ArrowRight,LogOut,Ticket,CheckCircle,Download,Wallet,ChevronLeft,Search,Menu as MenuIcon,X}from'lucide-react';import api from './api';import OnlinePayment from './Payment';import BookingOptions from './BookingOptions';import CancelBookingDialog from './CancelBookingDialog';import RestaurantAdmin from './RestaurantAdmin';import { bookingTimeSlots } from './bookingTimeSlots';import { getRestaurantDateOffset, isBookingSlotPast } from './bookingDateTime';import{jsPDF}from'jspdf';
const money=n=>'₹'+Number(n||0).toLocaleString('en-IN');const dateFmt=d=>new Date(d+'T00:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
function Header() {
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('dinebook_user') || 'null'));
  const [mobile, setMobile] = useState(false);
  const routeLocation = useLocation();

  useEffect(() => {
    const sync = () => setUser(JSON.parse(localStorage.getItem('dinebook_user') || 'null'));
    sync();
    window.addEventListener('storage', sync);
    window.addEventListener('dinebook:auth-change', sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('dinebook:auth-change', sync);
    };
  }, [routeLocation.pathname]);

  function logout() {
    localStorage.clear();
    setUser(null);
    window.location.href = '/';
  }

  return (
    <header className="nav">
      <Link className="brand" to="/"><span className="brand-icon"><Utensils size={19} /></span>Dine<span>Book</span></Link>
      <nav className={mobile ? 'navlinks open' : 'navlinks'}>
        <Link to="/restaurants">Restaurants</Link>
        <Link to="/my-bookings">My Bookings</Link>
        {user?.role === 'admin' && <Link to="/restaurant-admin">Manage bookings</Link>}
        <Link to="/restaurants" className="nav-cta">Find a table <ArrowRight size={16} /></Link>
        {user
          ? <button className="user-pill" onClick={logout} aria-label="Sign out of DineBook"><span className="avatar">{user.name?.[0]?.toUpperCase()}</span>{user.name.split(' ')[0]} <span>Sign out</span><LogOut size={15} /></button>
          : <Link to="/login" className="login-link">Sign in</Link>}
      </nav>
      <button className="menu-toggle" onClick={() => setMobile(!mobile)}>{mobile ? <X /> : <MenuIcon />}</button>
    </header>
  );
}
function Toast({message}){return message?<div className="toast">{message}</div>:null}
function Home(){return <><section className="hero"><div className="hero-overlay"/><div className="hero-content"><span className="eyebrow"><span/> YOUR NEXT GREAT MEAL STARTS HERE</span><h1>Good food.<br/><em>Great company.</em><br/>Your table awaits.</h1><p>Discover Erode's favourite restaurants and reserve your perfect table in just a few clicks.</p><Link to="/restaurants" className="primary">Explore restaurants <ArrowRight size={18}/></Link><div className="hero-stats"><div><strong>12+</strong><span>Table options</span></div><div><strong>Easy</strong><span>Instant booking</span></div><div><strong>Secure</strong><span>Advance payment</span></div></div></div><div className="hero-note"><span>01 / EXPERIENCE</span><b>Dining, made effortless.</b></div></section><section className="section wrap"><div className="section-heading"><div><span className="eyebrow">CURATED FOR YOU</span><h2>Find your <em>flavour</em></h2><p>Explore places to eat across Erode.</p></div><Link to="/restaurants" className="text-link">View all restaurants <ArrowRight size={16}/></Link></div><RestaurantGrid limit={3}/></section><section className="how wrap"><span className="eyebrow">THREE SIMPLE STEPS</span><h2>Your table, <em>sorted.</em></h2><div className="steps"><article><b>01</b><h3>Pick a place</h3><p>Explore restaurants, menus and the vibe that suits your plans.</p></article><article><b>02</b><h3>Choose your table</h3><p>Select your date, time, guests and a table that is available.</p></article><article><b>03</b><h3>Confirm & enjoy</h3><p>Pay a small advance, get your receipt and arrive stress-free.</p></article></div></section></>}
function RestaurantGrid({limit}){const[data,setData]=useState([]),[error,setError]=useState('');useEffect(()=>{api.get('/restaurants').then(r=>setData(r.data)).catch(()=>setError('Could not load restaurants. Is the backend running?'))},[]);return <>{error&&<div className="error">{error}</div>}<div className="restaurant-grid">{data.slice(0,limit||data.length).map(r=><RestaurantCard key={r._id} r={r}/>)}</div></>}
function RestaurantCard({r}){return <Link to={`/restaurant/${r._id}`} className="restaurant-card"><div className="card-image"><img src={r.image} alt={r.name} onError={e=>e.currentTarget.src='https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1200&q=80'}/><span className="rating"><Star size={14} fill="currentColor"/>{r.rating}</span><span className="price-tag">{money(r.priceForTwo)} for two</span></div><div className="card-body"><span className="cuisine">{r.cuisine}</span><h3>{r.name}</h3><p><MapPin size={15}/>{r.address}</p><div className="card-bottom"><span><Clock size={14}/>{r.openingHours}</span><b>Explore <ArrowRight size={15}/></b></div></div></Link>}
function Restaurants(){const[search,setSearch]=useState('');return <main className="wrap page"><div className="page-title"><span className="eyebrow">ERODE, TAMIL NADU</span><h1>Restaurants to <em>love.</em></h1><p>Find your next favourite spot and book a table.</p></div><div className="searchbox"><Search/><input placeholder="Search restaurant or cuisine" value={search} onChange={e=>setSearch(e.target.value)}/></div><RestaurantSearch search={search}/></main>}
function RestaurantSearch({search}){const[data,setData]=useState([]);useEffect(()=>{api.get('/restaurants').then(r=>setData(r.data)).catch(()=>{})},[]);const filtered=data.filter(r=>(r.name+' '+r.cuisine+' '+r.address).toLowerCase().includes(search.toLowerCase()));return <div className="restaurant-grid">{filtered.map(r=><RestaurantCard key={r._id} r={r}/>)}{!filtered.length&&<p>No restaurants found matching your search.</p>}</div>}
function RestaurantDetails(){const{id}=useParams(),[r,setR]=useState(null),[cat,setCat]=useState('All'),[guests,setGuests]=useState(2),[time,setTime]=useState('19:00');useEffect(()=>{api.get('/restaurants/'+id).then(x=>setR(x.data)).catch(()=>{})},[id]);if(!r)return <div className="wrap page">Loading restaurant...</div>;const categories=['All',...new Set(r.menu.map(m=>m.category))];return <main className="wrap page detail"><Link to="/restaurants" className="back"><ChevronLeft size={16}/> All restaurants</Link><div className="detail-hero"><img src={r.image} alt={r.name}/><div className="detail-overlay"/><div className="detail-title"><span className="eyebrow">{r.cuisine}</span><h1>{r.name}</h1><p><MapPin size={16}/>{r.address}</p><p><Star size={16} fill="currentColor"/> {r.rating} rating · {r.openingHours}</p></div></div><div className="detail-columns"><section><div className="section-heading compact"><div><span className="eyebrow">MADE WITH LOVE</span><h2>Our <em>menu</em></h2></div></div><div className="filters">{categories.map(c=><button key={c} className={cat===c?'active':''} onClick={()=>setCat(c)}>{c}</button>)}</div><div className="menu-list">{r.menu.filter(m=>cat==='All'||m.category===cat).map((m,i)=><article key={i} className="menu-item"><div><span className="menu-cat">{m.category}</span><h3>{m.name}</h3><p>{m.description}</p></div><b>{money(m.price)}</b></article>)}</div></section><aside className="book-card"><span className="eyebrow">MAKE IT A MOMENT</span><h3>Reserve your<br/><em>table.</em></h3><p>Skip the wait. Choose your table and book ahead.</p><BookingOptions restaurant={r} guests={guests} time={time} onGuestsChange={setGuests} onTimeChange={setTime}/><Link className="primary full" to={`/book/${r._id}?guests=${guests}&time=${time}`}>Book a table <ArrowRight size={18}/></Link><small>Advance reservation fee ₹200</small></aside></div></main>}
function Booking() {
  const { id } = useParams();
  const navigate = useNavigate();
  const bookingParams = new URLSearchParams(window.location.search);
  const [r, setR] = useState(null);
  const [date, setDate] = useState(() => getRestaurantDateOffset(1));
  const [now, setNow] = useState(() => new Date());
  const [time, setTime] = useState(bookingParams.get('time') || '19:00');
  const [guests, setGuests] = useState(Number(bookingParams.get('guests') || 2));
  const [booked, setBooked] = useState([]);
  const [table, setTable] = useState('');
  const [err, setErr] = useState('');
  const slotIsPast = isBookingSlotPast(date, time, now);

  useEffect(() => {
    api.get('/restaurants/' + id).then(response => setR(response.data)).catch(() => {});
  }, [id]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setTable('');
    let active = true;

    function refreshAvailability() {
      setTable('');
      if (!date || !time || isBookingSlotPast(date, time)) {
        setBooked([]);
        return;
      }

      api.get(`/bookings/availability/${id}`, { params: { date, time } })
        .then(response => {
          if (active) setBooked(response.data.bookedTables);
        })
        .catch(() => {
          if (active) setBooked([]);
        });
    }

    refreshAvailability();
    window.addEventListener('focus', refreshAvailability);
    return () => {
      active = false;
      window.removeEventListener('focus', refreshAvailability);
    };
  }, [id, date, time]);

  if (!r) return <main className="wrap page">Loading...</main>;

  function changeDate(nextDate) {
    setDate(nextDate);
    setTable('');
    if (isBookingSlotPast(nextDate, time)) {
      const nextAvailableTime = bookingTimeSlots.find(slot => !isBookingSlotPast(nextDate, slot));
      if (nextAvailableTime) setTime(nextAvailableTime);
    }
  }

  async function next() {
    setErr('');
    if (slotIsPast) return setErr('This time slot has already passed. Please choose another time.');
    if (!localStorage.getItem('dinebook_token')) {
      return navigate('/login', { state: { from: `/book/${id}` } });
    }
    if (!table) return setErr('Please select an available table.');
    try {
      const result = await api.post('/bookings', {
        restaurantId: id,
        date,
        time,
        tableNumber: table,
        guests
      });
      navigate(`/payment/${result.data._id}`);
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not create booking. Please try again.');
    }
  }

  return (
    <main className="wrap page booking-page">
      <Link to={`/restaurant/${id}`} className="back"><ChevronLeft size={16} /> Back to restaurant</Link>
      <div className="booking-head">
        <div>
          <span className="eyebrow">YOUR DINING EXPERIENCE</span>
          <h1>Choose your <em>table.</em></h1>
          <p>{r.name} · {r.address}</p>
        </div>
        <div className="step-chip">STEP 1 OF 2</div>
      </div>
      <div className="booking-layout">
        <section className="booking-main">
          <div className="booking-controls">
            <label>Booking date
              <input
                type="date"
                min={getRestaurantDateOffset(0, now)}
                value={date}
                onChange={event => changeDate(event.target.value)}
              />
            </label>
            <label>Time slot
              <select value={time} onChange={event => setTime(event.target.value)}>
                {bookingTimeSlots.map(slot => (
                  <option key={slot} value={slot} disabled={isBookingSlotPast(date, slot, now)}>
                    {new Date(`2000-01-01T${slot}`).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}
                  </option>
                ))}
              </select>
            </label>
            <label>Guests
              <select value={guests} onChange={event => setGuests(Number(event.target.value))}>
                {[1, 2, 3, 4].map(count => <option key={count}>{count}</option>)}
              </select>
            </label>
          </div>
          <div className="table-area">
            <div className="table-screen">RESTAURANT FLOOR · TABLE MAP</div>
            <div className="tables-grid">
              {r.tables.map(item => {
                const isBooked = booked.includes(item.number);
                const selected = table === item.number;
                const capacity = item.seats >= guests;
                return (
                  <button
                    key={item.number}
                    disabled={slotIsPast || isBooked || !capacity}
                    className={`table ${slotIsPast ? 'booked' : isBooked ? 'booked' : selected ? 'selected' : 'available'}`}
                    onClick={() => setTable(item.number)}
                  >
                    <span>{item.number}</span>
                    <small>{slotIsPast ? 'Time passed' : isBooked ? 'Booked' : `${item.seats} seats`}</small>
                  </button>
                );
              })}
            </div>
            {slotIsPast && <p className="error" role="status">This time slot has passed. Choose a future time.</p>}
            <div className="legend">
              <span><i className="available-dot" />Available</span>
              <span><i className="selected-dot" />Selected</span>
              <span><i className="booked-dot" />Booked</span>
            </div>
            <p className="table-tip">Choose a table to continue. Tables that cannot accommodate your guest count are disabled.</p>
          </div>
        </section>
        <aside className="booking-summary">
          <span className="eyebrow">BOOKING SUMMARY</span>
          <h3>{r.name}</h3>
          <p><CalendarDays />{dateFmt(date)}</p>
          <p><Clock />{new Date(`2000-01-01T${time}`).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</p>
          <p><Users />{guests} guests</p>
          <div className="summary-table"><span>Selected table</span><b>{table || 'Not selected'}</b></div>
          <div className="summary-price"><span>Advance payment</span><strong>₹200</strong></div>
          <p className="summary-note">This advance is a reservation fee for this demo. Remaining bill is payable at restaurant.</p>
          {err && <div className="error">{err}</div>}
          <button className="primary full" onClick={next}>Continue to payment <ArrowRight /></button>
        </aside>
      </div>
    </main>
  );
}
function Payment(){return <OnlinePayment/>}
function downloadReceipt(b){const doc=new jsPDF();doc.setFillColor(20,40,31);doc.rect(0,0,210,42,'F');doc.setTextColor(255,255,255);doc.setFontSize(22);doc.text('DineBook',16,19);doc.setFontSize(10);doc.text('TABLE BOOKING RECEIPT',16,30);doc.setTextColor(25,35,28);doc.setFontSize(15);doc.text(b.bookingStatus==='cancelled'?'Booking cancelled!':'Booking confirmed!',16,58);doc.setFontSize(11);const lines=[['Booking ID',b.bookingCode||b._id],['Restaurant',b.restaurant?.name||'Restaurant'],['Address',b.restaurant?.address||''],['Date',dateFmt(b.date)],['Time',b.time],['Table',b.tableNumber],['Guests',String(b.guests)],['Advance paid',`₹${b.advanceAmount??200}`],['Payment status',b.paymentStatus.toUpperCase()],['Booking status',b.bookingStatus.toUpperCase()]];let y=75;lines.forEach(([k,v])=>{doc.setTextColor(110,110,110);doc.text(k,16,y);doc.setTextColor(30,30,30);doc.text(String(v),90,y);y+=12});doc.setDrawColor(210,210,210);doc.line(16,y+4,194,y+4);doc.setFontSize(10);doc.setTextColor(100,100,100);doc.text(b.bookingStatus==='cancelled'?'Advance payment is non-refundable. No refund was issued.':'Thank you for choosing DineBook. Enjoy your meal!',16,y+17);doc.save(`DineBook-${b.bookingCode||b._id}.pdf`)}
function Confirmation() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/bookings/mine')
      .then(response => {
        const currentBooking = response.data.find(item => item._id === id);
        if (!currentBooking) {
          if (active) setError('Booking not found.');
          return;
        }
        if (currentBooking.paymentStatus !== 'paid' || currentBooking.bookingStatus === 'pending') {
          navigate(`/payment/${id}`, { replace: true });
          return;
        }
        if (!['confirmed', 'completed'].includes(currentBooking.bookingStatus)) {
          if (active) setError('This booking is no longer available.');
          return;
        }
        if (active) setBooking(currentBooking);
      })
      .catch(() => navigate('/login', { replace: true }));
    return () => { active = false; };
  }, [id, navigate]);

  if (!booking) return <main className="wrap page">{error || 'Loading receipt...'}</main>;

  return (
    <main className="wrap page confirmation">
      <div className="success-icon"><CheckCircle size={40} /></div>
      <span className="eyebrow">YOU'RE ALL SET</span>
      <h1>Booking <em>confirmed!</em></h1>
      <p>Your table is waiting. Save your receipt for a smooth arrival.</p>
      <div className="ticket">
        <div className="ticket-head">
          <div><span className="eyebrow">BOOKING ID</span><b>{booking.bookingCode || booking._id}</b></div>
          <span className="paid-pill">PAID</span>
        </div>
        <div className="ticket-restaurant">
          <h3>{booking.restaurant?.name}</h3>
          <p>{booking.restaurant?.address}</p>
        </div>
        <div className="ticket-grid">
          <div><small>DATE</small><b>{dateFmt(booking.date)}</b></div>
          <div><small>TIME</small><b>{booking.time}</b></div>
          <div><small>TABLE</small><b>{booking.tableNumber}</b></div>
          <div><small>GUESTS</small><b>{booking.guests}</b></div>
        </div>
        <div className="ticket-total"><span>Advance paid</span><b>₹{booking.advanceAmount ?? 200}</b></div>
        <button className="primary full" onClick={() => downloadReceipt(booking)}><Download /> Download receipt (PDF)</button>
      </div>
      <Link className="text-link" to="/my-bookings">View my bookings <ArrowRight /></Link>
    </main>
  );
}
function MyBookings() {
  const [data, setData] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelError, setCancelError] = useState('');
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    api.get('/bookings/mine')
      .then(response => setData(response.data))
      .catch(() => setError('Please login to view bookings.'));
  }, []);

  async function confirmCancellation() {
    if (!cancelTarget) return;
    setCancelling(true);
    setCancelError('');
    try {
      const { data: response } = await api.delete(`/bookings/${cancelTarget._id}`);
      setData(bookings => bookings.filter(booking => booking._id !== cancelTarget._id));
      setNotice(response.message || 'Booking cancelled.');
      setCancelTarget(null);
    } catch (cancelRequestError) {
      setCancelError(cancelRequestError.response?.data?.message || 'Could not cancel this booking. Please try again.');
    } finally {
      setCancelling(false);
    }
  }

  return (
    <main className="wrap page">
      <div className="page-title">
        <span className="eyebrow">YOUR DINING PLANS</span>
        <h1>My <em>bookings.</em></h1>
        <p>All your reservations, in one place.</p>
      </div>
      {error && <div className="error">{error} <Link to="/login">Login</Link></div>}
      {notice && <div className="cancel-notice" role="status">{notice}</div>}
      {!data.length && !error && (
        <div className="empty">
          <Ticket />
          <h3>No bookings yet</h3>
          <p>Your upcoming reservations will show up here.</p>
          <Link to="/restaurants" className="primary">Explore restaurants</Link>
        </div>
      )}
      <div className="booking-list">
        {data.map(booking => {
          const canCancel = !['cancelled', 'completed'].includes(booking.bookingStatus);
          const amount = booking.advanceAmount ?? 200;
          const visibleStatus = booking.paymentStatus === 'paid' ? booking.bookingStatus : 'pending';
          return (
            <article className="booking-card" key={booking._id}>
              <img src={booking.restaurant?.image} alt="" />
              <div className="booking-card-info">
                <span className={`status ${visibleStatus}`}>{visibleStatus === 'pending' ? 'Payment pending' : visibleStatus}</span>
                <h3>{booking.restaurant?.name}</h3>
                <p><CalendarDays />{dateFmt(booking.date)} · {booking.time}</p>
                <p><Users />{booking.guests} guests · Table {booking.tableNumber}</p>
                <p><MapPin />{booking.restaurant?.address}</p>
              </div>
              <div className="booking-actions">
                <b>₹{amount} {booking.paymentStatus === 'paid' ? 'paid' : 'pending'}</b>
                <div className="booking-action-buttons">
                  {booking.paymentStatus === 'paid'
                    ? <button className="outline" onClick={() => downloadReceipt(booking)}><Download size={15} /> Receipt</button>
                    : canCancel && <Link className="outline" to={`/payment/${booking._id}`}>Pay advance</Link>}
                  {canCancel && (
                    <button
                      className="outline cancel-booking-button"
                      onClick={() => {
                        setCancelTarget(booking);
                        setCancelError('');
                      }}
                    >
                      Cancel booking
                    </button>
                  )}
                  {booking.bookingStatus === 'cancelled' && booking.paymentStatus === 'paid' && (
                    <span className="cancelled-payment-note">Advance payment not refunded</span>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {cancelTarget && (
        <CancelBookingDialog
          booking={cancelTarget}
          error={cancelError}
          busy={cancelling}
          onKeep={() => setCancelTarget(null)}
          onConfirm={confirmCancellation}
        />
      )}
    </main>
  );
}
function Auth({ register = false }) {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await api.post(`/auth/${register ? 'register' : 'login'}`, { name, email, password });
      localStorage.setItem('dinebook_token', response.data.token);
      localStorage.setItem('dinebook_user', JSON.stringify(response.data.user));
      window.dispatchEvent(new Event('dinebook:auth-change'));
      navigate(response.data.user.role === 'admin' ? '/restaurant-admin' : '/restaurants');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to login. Check backend connection.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-wrap">
      <div className="auth-art">
        <span className="eyebrow">DINEBOOK · ERODE</span>
        <h2>Moments worth<br /><em>making time for.</em></h2>
        <p>Good food brings people together. We&apos;ll help you find the table.</p>
      </div>
      <form className="auth-form" onSubmit={submit}>
        <span className="eyebrow">WELCOME {register ? 'ABOARD' : 'BACK'}</span>
        <h1>{register ? 'Create account' : 'Sign in'}<em>.</em></h1>
        <p>{register ? 'Start planning your next dining experience.' : 'Your favourite tables are just a click away.'}</p>
        {register && <label>Full name<input required value={name} onChange={event => setName(event.target.value)} placeholder="Your name" /></label>}
        <label>Email address<input type="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" /></label>
        <label>Password<input type="password" minLength={6} required value={password} onChange={event => setPassword(event.target.value)} placeholder="At least 6 characters" /></label>
        {error && <div className="error">{error}</div>}
        <button className="primary full" disabled={loading}>
          {loading ? 'Please wait…' : register ? 'Create account' : 'Sign in'} <ArrowRight />
        </button>
        <div className="auth-switch">
          {register ? 'Already have an account?' : 'New to DineBook?'}{' '}
          <Link to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create account'}</Link>
        </div>
      </form>
    </main>
  );
}
function Footer(){return <footer><div className="wrap footer"><Link className="brand" to="/"><span className="brand-icon"><Utensils size={18}/></span>Dine<span>Book</span></Link><p>Made for good food and great company.</p><small>© 2026 DineBook · Demo project</small></div></footer>}
export default function App() {
  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/restaurants" element={<Restaurants />} />
        <Route path="/restaurant/:id" element={<RestaurantDetails />} />
        <Route path="/book/:id" element={<Booking />} />
        <Route path="/payment/:id" element={<Payment />} />
        <Route path="/confirmation/:id" element={<Confirmation />} />
        <Route path="/my-bookings" element={<MyBookings />} />
        <Route path="/restaurant-admin" element={<RestaurantAdmin />} />
        <Route path="/login" element={<Auth />} />
        <Route path="/register" element={<Auth register />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
      <Footer />
    </>
  );
}
