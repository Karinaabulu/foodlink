'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../../lib/supabase';

type MenuItem = {
  id: string;
  name: string;
  description: string;
  price: number;
  emoji: string;
};

type Restaurant = {
  id: string;
  name: string;
  category: string;
  deliveryFee: number;
  emoji: string;
  menu: MenuItem[];
};

type CartItem = MenuItem & {
  quantity: number;
};

type SharedGroupItem = {
  id: string;
  user_id: string;
  item_name: string;
  quantity: number;
  unit_price: number;
};

const restaurants: Restaurant[] = [
  {
    id: 'chicken-house',
    name: 'Chicken House',
    category: 'Chicken · Fast food',
    deliveryFee: 3000,
    emoji: '🍗',
    menu: [
      {
        id: 'chicken-burger',
        name: 'Chicken Burger',
        description: 'Crispy chicken, lettuce and sauce',
        price: 4500,
        emoji: '🍔',
      },
      {
        id: 'chicken-fries',
        name: 'Chicken & Fries',
        description: 'Crispy chicken with golden fries',
        price: 6500,
        emoji: '🍟',
      },
      {
        id: 'wings',
        name: 'Chicken Wings',
        description: 'Saucy wings with a side',
        price: 5000,
        emoji: '🍗',
      },
    ],
  },
  {
    id: 'pasta-place',
    name: 'The Pasta Place',
    category: 'Pasta · Comfort food',
    deliveryFee: 3500,
    emoji: '🍝',
    menu: [
      {
        id: 'alfredo',
        name: 'Creamy Alfredo',
        description: 'Creamy pasta with a rich sauce',
        price: 7000,
        emoji: '🍝',
      },
      {
        id: 'jollof-pasta',
        name: 'Jollof Pasta',
        description: 'Spiced pasta with a tomato base',
        price: 5500,
        emoji: '🍜',
      },
      {
        id: 'mac-cheese',
        name: 'Mac & Cheese',
        description: 'Cheesy baked macaroni',
        price: 6000,
        emoji: '🧀',
      },
    ],
  },
  {
    id: 'chop-life',
    name: 'Chop Life Kitchen',
    category: 'Nigerian · Local meals',
    deliveryFee: 2500,
    emoji: '🍛',
    menu: [
      {
        id: 'jollof-rice',
        name: 'Jollof Rice',
        description: 'Party-style jollof rice',
        price: 4000,
        emoji: '🍛',
      },
      {
        id: 'fried-rice',
        name: 'Fried Rice',
        description: 'Vegetable fried rice',
        price: 4500,
        emoji: '🍚',
      },
      {
        id: 'plantain',
        name: 'Fried Plantain',
        description: 'Sweet golden plantain',
        price: 2000,
        emoji: '🍌',
      },
    ],
  },
];

function formatNaira(amount: number) {
  return `₦${amount.toLocaleString('en-NG')}`;
}

export default function OrderingPage() {
  const [user, setUser] = useState<User | null>(null);
  const [studentName, setStudentName] = useState('Student');
  const [authLoading, setAuthLoading] = useState(true);

  const [selectedRestaurant, setSelectedRestaurant] =
    useState<Restaurant>(restaurants[0]);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [groupCode, setGroupCode] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [participants, setParticipants] = useState(1);
  const [groupStatus, setGroupStatus] = useState('');
  const [isGroupActive, setIsGroupActive] = useState(false);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [groupLoading, setGroupLoading] = useState(false);
  const [sharedItems, setSharedItems] = useState<SharedGroupItem[]>([]);
  const [sharedCartLoading, setSharedCartLoading] = useState(false);
  const [pickupLocation, setPickupLocation] = useState('Chicken House, Lagos (demo pickup point)');
  const [deliveryAddress, setDeliveryAddress] = useState('Pan-Atlantic University, Lagos');
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [orderSubmitStatus, setOrderSubmitStatus] = useState('');

  useEffect(() => {
    async function loadUser() {
      const { data } = await supabase.auth.getUser();

      if (data.user) {
        setUser(data.user);
        setStudentName(
          data.user.user_metadata?.full_name ||
            data.user.email?.split('@')[0] ||
            'Student'
        );
      }

      setAuthLoading(false);
    }

    void loadUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);

      if (currentUser) {
        setStudentName(
          currentUser.user_metadata?.full_name ||
            currentUser.email?.split('@')[0] ||
            'Student'
        );
      } else {
        setStudentName('Student');
        setActiveGroupId(null);
        setGroupCode('');
        setIsGroupActive(false);
      }

      setAuthLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!activeGroupId) {
      setSharedItems([]);
      return;
    }

    let isMounted = true;

    async function loadSharedItems() {
      setSharedCartLoading(true);

      const { data, error } = await supabase
        .from('food_group_items')
        .select('id, user_id, item_name, quantity, unit_price')
        .eq('group_id', activeGroupId)
        .order('created_at', { ascending: true });

      if (!isMounted) return;

      if (error) {
        setGroupStatus(`Could not load shared meals: ${error.message}`);
      } else {
        setSharedItems((data ?? []) as SharedGroupItem[]);
      }

      setSharedCartLoading(false);
    }

    void loadSharedItems();

    const channel = supabase
      .channel(`food-group-items-${activeGroupId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'food_group_items',
          filter: `group_id=eq.${activeGroupId}`,
        },
        () => void loadSharedItems()
      )
      .subscribe();

    return () => {
      isMounted = false;
      void supabase.removeChannel(channel);
    };
  }, [activeGroupId]);

  useEffect(() => {
    if (!activeGroupId) return;

    let isMounted = true;

    async function refreshMemberCount() {
      const { count, error } = await supabase
        .from('food_group_members')
        .select('user_id', { count: 'exact', head: true })
        .eq('group_id', activeGroupId);

      if (!isMounted) return;

      if (!error && count !== null) {
        setParticipants(Math.max(1, count));
      }
    }

    void refreshMemberCount();

    const channel = supabase
      .channel(`food-group-members-${activeGroupId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'food_group_members',
          filter: `group_id=eq.${activeGroupId}`,
        },
        () => void refreshMemberCount()
      )
      .subscribe();

    return () => {
      isMounted = false;
      void supabase.removeChannel(channel);
    };
  }, [activeGroupId]);

  const sharedFoodSubtotal = sharedItems.reduce(
    (total, item) => total + item.unit_price * item.quantity,
    0
  );

  const foodSubtotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const deliveryShare = isGroupActive
    ? Math.ceil(selectedRestaurant.deliveryFee / participants)
    : selectedRestaurant.deliveryFee;

  const orderTotal = foodSubtotal + deliveryShare;
  const sharedGroupTotal =
    sharedFoodSubtotal + selectedRestaurant.deliveryFee;

  const checkoutFoodSubtotal = isGroupActive
    ? sharedFoodSubtotal
    : foodSubtotal;

  const checkoutItemCount = isGroupActive
    ? sharedItems.reduce((sum, item) => sum + item.quantity, 0)
    : cart.reduce((sum, item) => sum + item.quantity, 0);

  const checkoutTotal = isGroupActive
    ? sharedGroupTotal
    : orderTotal;

  async function addToCart(item: MenuItem) {
    setCart(currentCart => {
      const existing = currentCart.find(cartItem => cartItem.id === item.id);

      if (existing) {
        return currentCart.map(cartItem =>
          cartItem.id === item.id
            ? { ...cartItem, quantity: cartItem.quantity + 1 }
            : cartItem
        );
      }

      return [...currentCart, { ...item, quantity: 1 }];
    });

    if (isGroupActive && activeGroupId && user) {
      const { error } = await supabase.from('food_group_items').insert({
        group_id: activeGroupId,
        user_id: user.id,
        item_name: item.name,
        quantity: 1,
        unit_price: item.price,
      });

      if (error) {
        setGroupStatus(
          `Added to your cart, but shared cart failed: ${error.message}`
        );
      } else {
        setGroupStatus(`${item.name} added to the shared group cart.`);
      }
    }
  }

  function changeQuantity(itemId: string, change: number) {
    setCart(currentCart =>
      currentCart
        .map(item =>
          item.id === itemId
            ? { ...item, quantity: item.quantity + change }
            : item
        )
        .filter(item => item.quantity > 0)
    );
  }

  async function changeSharedQuantity(
    item: SharedGroupItem,
    change: number
  ) {
    if (!user || !activeGroupId) return;

    if (item.user_id !== user.id) {
      setGroupStatus('You can only edit meals you added.');
      return;
    }

    const nextQuantity = item.quantity + change;
    let result;

    if (nextQuantity <= 0) {
      result = await supabase
        .from('food_group_items')
        .delete()
        .eq('id', item.id)
        .eq('user_id', user.id);
    } else {
      result = await supabase
        .from('food_group_items')
        .update({ quantity: nextQuantity })
        .eq('id', item.id)
        .eq('user_id', user.id);
    }

    if (result.error) {
      setGroupStatus(`Could not update shared meal: ${result.error.message}`);
    } else {
      setGroupStatus(
        nextQuantity <= 0
          ? `${item.item_name} removed from the group cart.`
          : `${item.item_name} quantity updated.`
      );
    }
  }

  async function createGroup() {
    if (!user) {
      setGroupStatus('Please sign in before creating a group.');
      return;
    }

    setGroupLoading(true);
    setGroupStatus('');

    const newCode = Math.random()
      .toString(36)
      .substring(2, 8)
      .toUpperCase();

    const { data: group, error: groupError } = await supabase
      .from('food_groups')
      .insert({
        code: newCode,
        restaurant_name: selectedRestaurant.name,
        delivery_fee: selectedRestaurant.deliveryFee,
        created_by: user.id,
      })
      .select('id, code, restaurant_name, delivery_fee')
      .single();

    if (groupError || !group) {
      setGroupStatus(
        groupError?.message || 'Could not create the group. Try again.'
      );
      setGroupLoading(false);
      return;
    }

    const { error: memberError } = await supabase
      .from('food_group_members')
      .insert({
        group_id: group.id,
        user_id: user.id,
      });

    if (memberError) {
      setGroupStatus(
        `The group was created, but joining failed: ${memberError.message}`
      );
      setGroupLoading(false);
      return;
    }

    setActiveGroupId(group.id);
    setGroupCode(group.code);
    setJoinCode('');
    setParticipants(1);
    setIsGroupActive(true);
    setGroupStatus(
      `Group ${group.code} is live! Share the code with your friends.`
    );
    setGroupLoading(false);
  }

  async function joinGroup() {
    if (!user) {
      setGroupStatus('Please sign in before joining a group.');
      return;
    }

    const enteredCode = joinCode.trim().toUpperCase();

    if (!enteredCode) {
      setGroupStatus('Enter a group code first.');
      return;
    }

    setGroupLoading(true);
    setGroupStatus('');

    const { data: group, error: groupError } = await supabase
      .from('food_groups')
      .select('id, code, restaurant_name, delivery_fee')
      .eq('code', enteredCode)
      .maybeSingle();

    if (groupError || !group) {
      setGroupStatus('Group not found. Check the code and try again.');
      setGroupLoading(false);
      return;
    }

    const { error: memberError } = await supabase
      .from('food_group_members')
      .insert({
        group_id: group.id,
        user_id: user.id,
      });

    // 23505 means this student has already joined this group.
    if (memberError && memberError.code !== '23505') {
      setGroupStatus(`Could not join group: ${memberError.message}`);
      setGroupLoading(false);
      return;
    }

    const matchingRestaurant = restaurants.find(
      restaurant => restaurant.name === group.restaurant_name
    );

    if (matchingRestaurant) {
      setSelectedRestaurant(matchingRestaurant);
      setPickupLocation(`${matchingRestaurant.name}, Lagos (demo pickup point)`);
    }

    const { data: count, error: countError } = await supabase.rpc(
      'get_food_group_member_count',
      { group_uuid: group.id }
    );

    setActiveGroupId(group.id);
    setGroupCode(group.code);
    setParticipants(countError ? 1 : Math.max(1, count));
    setIsGroupActive(true);
    setGroupStatus(`You joined group ${group.code}!`);
    setGroupLoading(false);
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert('Could not sign out. Please try again.');
    }
  }

  async function copyGroupCode() {
    if (!groupCode) return;

    try {
      await navigator.clipboard.writeText(groupCode);
      setGroupStatus(`Group code ${groupCode} copied. Send it to your friends!`);
    } catch {
      setGroupStatus(
        `Your group code is ${groupCode}. Copy it and share it with your friends.`
      );
    }
  }

  async function placeDemoOrder() {
    if (!user) {
      alert('Please sign in before placing an order.');
      return;
    }
    if (!pickupLocation.trim()) {
      alert('Enter the food pickup location first.');
      return;
    }
    if (!deliveryAddress.trim()) {
      alert('Enter a delivery address first.');
      return;
    }
    const orderItems = isGroupActive
      ? sharedItems.map(item => ({
          name: item.item_name,
          quantity: item.quantity,
          price: item.unit_price,
          added_by: item.user_id,
        }))
      : cart.map(item => ({
          name: item.name,
          quantity: item.quantity,
          price: item.price,
        }));

    if (orderItems.length === 0) {
      alert('Add at least one meal before placing your order.');
      return;
    }

    setOrderSubmitting(true);
    setOrderSubmitStatus('');
    const customerName =
      user.user_metadata?.full_name || user.email?.split('@')[0] || 'Customer';

    const { data, error } = await supabase
      .from('foodlink_orders')
      .insert({
        customer_id: user.id,
        customer_name: customerName,
        order_type: isGroupActive ? 'group' : 'individual',
        group_id: isGroupActive ? activeGroupId : null,
        restaurant_name: selectedRestaurant.name,
        pickup_location: pickupLocation.trim(),
        delivery_address: deliveryAddress.trim(),
        items: orderItems,
        food_subtotal: checkoutFoodSubtotal,
        delivery_fee: selectedRestaurant.deliveryFee,
        delivery_total: checkoutTotal,
        status: 'placed',
      })
      .select('id')
      .single();

    setOrderSubmitting(false);
    if (error || !data) {
      setOrderSubmitStatus(
        `Could not send order to runners. ${error?.message || 'Please try again.'}`
      );
      return;
    }

    setOrderSubmitStatus(`Order ${data.id.slice(0, 8)} sent to available runners!`);
    setCart([]);
    window.location.href = `/orders?id=${data.id}`;
  }

  if (authLoading) {
    return (
      <main className="order-page">
        <p className="order-loading">Loading FoodLink...</p>
      </main>
    );
  }

  return (
    <main className="order-page">
      <header className="order-nav">
        <Link href="/" className="order-brand">
          <span className="order-brand-mark">↗</span>
          <span>
            food<span>link</span>
            <small>PAU COMMUNITY</small>
          </span>
        </Link>

        <div className="order-account">
          {user ? (
            <>
              <span>Hi, {studentName}</span>
              <Link href="/profile" className="order-signout">
                Profile
              </Link>
              <Link href="/orders" className="order-signout">
                My orders
              </Link>
              <Link href="/runner" className="order-signout">
                Runner
              </Link>
              <button onClick={signOut} className="order-signout">
                Sign out
              </button>
            </>
          ) : (
            <Link href="/login" className="order-signout">
              Sign in
            </Link>
          )}
        </div>
      </header>

      <section className="order-welcome">
        <div className="order-eyebrow">
          <span /> FOODLINK ORDERING DEMO
        </div>

        <h1>
          What are we
          <br />
          <em>craving today?</em>
        </h1>

        <p>
          Pick your food, bring your people together, and share the delivery.
        </p>
      </section>

      <section className="order-layout">
        <div className="order-main">
          <div className="order-section-heading">
            <div>
              <span className="order-eyebrow">01 / CHOOSE A FOOD SPOT</span>
              <h2>Restaurants</h2>
            </div>
            <span className="order-sample-label">Sample menus</span>
          </div>

          <div className="restaurant-grid">
            {restaurants.map(restaurant => (
              <button
                key={restaurant.id}
                className={`restaurant-card ${
                  selectedRestaurant.id === restaurant.id
                    ? 'restaurant-selected'
                    : ''
                }`}
                onClick={() => {
                  setSelectedRestaurant(restaurant);
                  setPickupLocation(`${restaurant.name}, Lagos (demo pickup point)`);
                }}
              >
                <span className="restaurant-emoji">{restaurant.emoji}</span>
                <span className="restaurant-name">{restaurant.name}</span>
                <span className="restaurant-category">
                  {restaurant.category}
                </span>
                <span className="restaurant-fee">
                  Delivery {formatNaira(restaurant.deliveryFee)}
                </span>
              </button>
            ))}
          </div>

          <div className="order-section-heading menu-heading">
            <div>
              <span className="order-eyebrow">02 / PICK YOUR MEALS</span>
              <h2>{selectedRestaurant.name}</h2>
            </div>
          </div>

          <div className="menu-list">
            {selectedRestaurant.menu.map(item => (
              <article className="menu-item" key={item.id}>
                <div className="menu-emoji">{item.emoji}</div>

                <div className="menu-item-info">
                  <h3>{item.name}</h3>
                  <p>{item.description}</p>
                  <strong>{formatNaira(item.price)}</strong>
                </div>

                <button
                  className="menu-add-button"
                  onClick={() => addToCart(item)}
                >
                  + Add
                </button>
              </article>
            ))}
          </div>

          <section className="group-panel">
            <div className="order-eyebrow">03 / ORDER TOGETHER</div>
            <h2>Bring your people in.</h2>
            <p>
              Create a group and share the code with friends. Group members are
              stored in FoodLink’s database.
            </p>

            <button
              className="order-primary-button"
              onClick={createGroup}
              disabled={groupLoading}
            >
              {groupLoading ? 'Creating...' : 'Create group order ↗'}
            </button>

            {groupCode && (
              <div className="group-code-box">
                <span>Your group code</span>
                <strong>{groupCode}</strong>
                <small>Share this code with other FoodLink students.</small>
                <button
                  type="button"
                  className="group-code-copy"
                  onClick={() => void copyGroupCode()}
                >
                  Copy group code ↗
                </button>
              </div>
            )}

            <div className="join-group-row">
              <input
                value={joinCode}
                onChange={event => setJoinCode(event.target.value)}
                placeholder="Enter group code"
                maxLength={8}
                aria-label="Group code"
              />
              <button onClick={joinGroup} disabled={groupLoading}>
                {groupLoading ? 'Joining...' : 'Join group'}
              </button>
            </div>

            {groupStatus && <p className="group-status">{groupStatus}</p>}

            {isGroupActive && (
              <div className="group-participants">
                <span>Group participants</span>
                <strong>{participants}</strong>
              </div>
            )}

            {isGroupActive && (
              <div className="shared-group-cart">
                <div className="shared-group-cart-heading">
                  <div>
                    <span className="order-eyebrow">LIVE GROUP CART</span>
                    <h3>Everyone’s meals</h3>
                  </div>
                  <strong>
                    {sharedItems.reduce((sum, item) => sum + item.quantity, 0)}
                  </strong>
                </div>

                {sharedCartLoading ? (
                  <p className="shared-cart-empty">Loading group meals…</p>
                ) : sharedItems.length === 0 ? (
                  <p className="shared-cart-empty">
                    No meals added yet. Add a menu item to share it with your
                    group.
                  </p>
                ) : (
                  <div className="shared-group-cart-list">
                    {sharedItems.map(item => {
                      const isMine = item.user_id === user?.id;

                      return (
                        <div className="shared-group-cart-item" key={item.id}>
                          <div className="shared-group-cart-item-details">
                            <strong>{item.item_name}</strong>
                            <span className="shared-item-added-by">
                              Added by {isMine ? 'you' : 'group member'}
                            </span>
                            <span>
                              {formatNaira(item.unit_price)} each ·{' '}
                              {formatNaira(item.unit_price * item.quantity)}
                            </span>
                          </div>

                          {isMine ? (
                            <div className="shared-item-controls">
                              <button
                                type="button"
                                onClick={() =>
                                  void changeSharedQuantity(item, -1)
                                }
                                aria-label={`Decrease ${item.item_name} quantity`}
                              >
                                −
                              </button>
                              <span>{item.quantity}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  void changeSharedQuantity(item, 1)
                                }
                                aria-label={`Increase ${item.item_name} quantity`}
                              >
                                +
                              </button>
                              <button
                                type="button"
                                className="shared-item-remove"
                                onClick={() =>
                                  void changeSharedQuantity(
                                    item,
                                    -item.quantity
                                  )
                                }
                                aria-label={`Remove ${item.item_name} from shared cart`}
                              >
                                Remove
                              </button>
                            </div>
                          ) : (
                            <strong>{item.quantity}×</strong>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="shared-group-cart-total">
                  <span>Group food subtotal</span>
                  <strong>{formatNaira(sharedFoodSubtotal)}</strong>
                </div>

                <div className="shared-group-cart-total shared-group-cart-delivery">
                  <span>Delivery fee</span>
                  <strong>
                    {formatNaira(selectedRestaurant.deliveryFee)}
                  </strong>
                </div>

                <div className="shared-group-cart-total shared-group-cart-grand-total">
                  <span>Estimated group total</span>
                  <strong>{formatNaira(sharedGroupTotal)}</strong>
                </div>

                <p className="shared-cart-footnote">
                  Delivery share: about {formatNaira(deliveryShare)} per person
                  · Updates live when a group member adds or changes a meal.
                </p>
              </div>
            )}
          </section>
        </div>

        <aside className="order-cart">
          <div className="cart-heading">
            <div>
              <span className="order-eyebrow">YOUR ORDER</span>
              <h2>My cart</h2>
            </div>
            <span className="cart-count">{checkoutItemCount}</span>
          </div>

          {isGroupActive ? (
            sharedItems.length === 0 ? (
              <div className="cart-empty">
                <span>👥</span>
                <h3>Group cart is waiting</h3>
                <p>
                  Add a meal to the shared cart and everyone will see it live.
                </p>
              </div>
            ) : (
              <div className="cart-items">
                <p className="checkout-mode-label">SHARED GROUP ORDER</p>
                {sharedItems.map(item => (
                  <div className="cart-item" key={item.id}>
                    <div>
                      <h3>{item.item_name}</h3>
                                            <span>{formatNaira(item.unit_price)} each</span>
                      <small className="checkout-added-by">
                        {item.user_id === user?.id
                          ? 'Added by you'
                          : 'Added by a group member'}
                      </small>
                    </div>

                    {item.user_id === user?.id ? (
                      <div className="quantity-controls">
                        <button
                          onClick={() => void changeSharedQuantity(item, -1)}
                          aria-label={`Remove one ${item.item_name}`}
                        >
                          −
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          onClick={() => void changeSharedQuantity(item, 1)}
                          aria-label={`Add one ${item.item_name}`}
                        >
                          +
                        </button>
                      </div>
                    ) : (
                      <strong className="group-item-quantity">
                        {item.quantity}×
                      </strong>
                    )}
                  </div>
                ))}
              </div>
            )
          ) : cart.length === 0 ? (
            <div className="cart-empty">
              <span>🛍️</span>
              <h3>Your cart is waiting</h3>
              <p>Add something delicious from the menu.</p>
            </div>
          ) : (
            <div className="cart-items">
              {cart.map(item => (
                <div className="cart-item" key={item.id}>
                  <div>
                    <h3>{item.name}</h3>
                    <span>{formatNaira(item.price)}</span>
                  </div>

                  <div className="quantity-controls">
                    <button
                      onClick={() => changeQuantity(item.id, -1)}
                      aria-label={`Remove one ${item.name}`}
                    >
                      −
                    </button>
                    <span>{item.quantity}</span>
                    <button
                      onClick={() => changeQuantity(item.id, 1)}
                      aria-label={`Add one ${item.name}`}
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="cart-delivery-note">
            <span>Delivery fee</span>
            <strong>
              {isGroupActive
                ? `${formatNaira(deliveryShare)} / person`
                : formatNaira(deliveryShare)}
            </strong>
          </div>

          {isGroupActive && (
            <p className="cart-split-note">
              {formatNaira(selectedRestaurant.deliveryFee)} split between{' '}
              {participants} participant{participants === 1 ? '' : 's'}.
            </p>
          )}

          <div className="cart-total-row">
            <span>
              {isGroupActive ? 'Group food subtotal' : 'Food subtotal'}
            </span>
            <strong>{formatNaira(checkoutFoodSubtotal)}</strong>
          </div>

          <div className="cart-total-row">
            <span>Delivery share</span>
            <strong>{formatNaira(deliveryShare)}</strong>
          </div>

          <div className="cart-grand-total">
            <span>{isGroupActive ? 'Group total' : 'Total'}</span>
            <strong>{formatNaira(checkoutTotal)}</strong>
          </div>

          <label className="delivery-address-field">
            Food pickup location
            <input
              value={pickupLocation}
              onChange={event => setPickupLocation(event.target.value)}
              placeholder="Enter the store / pickup address"
            />
          </label>

          <label className="delivery-address-field">
            Delivery address
            <input
              value={deliveryAddress}
              onChange={event => setDeliveryAddress(event.target.value)}
              placeholder="Enter your delivery location"
            />
          </label>

          {orderSubmitStatus && (
            <p className="order-submit-status">{orderSubmitStatus}</p>
          )}

          <button
            className="order-primary-button checkout-button"
            onClick={() => void placeDemoOrder()}
            disabled={checkoutItemCount === 0 || orderSubmitting}
          >
            {isGroupActive
              ? orderSubmitting ? 'Sending to runners...' : 'Send group order to runners ↗'
              : orderSubmitting ? 'Sending to runners...' : 'Send order to runners ↗'}
          </button>

          <p className="cart-disclaimer">
            Demo only. No payment or real delivery is processed.
          </p>
        </aside>
      </section>

      <footer className="order-footer">
        FoodLink · Student innovation prototype · Sample restaurant data
      </footer>

      <style jsx global>{`
        .delivery-address-field {
          display: block;
          margin: 18px 0 10px;
          font-size: 12px;
          font-weight: 700;
          color: var(--order-ink);
        }
        .delivery-address-field input {
          display: block;
          width: 100%;
          margin-top: 8px;
          border: 1px solid #e4ded5;
          border-radius: 10px;
          padding: 13px 12px;
          background: #fffefa;
          color: var(--order-ink);
          font: inherit;
          font-weight: 500;
        }
        .order-submit-status {
          color: #2f6848;
          font-size: 12px;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }
        .order-page {
          --order-ink: #20201e;
          --order-cream: #f7f3eb;
          --order-orange: #f06b45;
          --order-muted: #77736c;
          min-height: 100vh;
          padding: 0 32px 40px;
          background: var(--order-cream);
          color: var(--order-ink);
          font-family: inherit;
        }

        .order-page * {
          box-sizing: border-box;
        }

        .order-nav {
          width: min(1240px, 100%);
          min-height: 82px;
          margin: 0 auto;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid #e5ddd4;
          gap: 16px;
        }

        .order-brand {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          color: var(--order-ink);
          text-decoration: none;
          font-size: 22px;
          font-weight: 800;
          letter-spacing: -1px;
        }

        .order-brand > span:last-child > span {
          color: var(--order-orange);
        }

        .order-brand small {
          display: block;
          margin-top: 5px;
          font-size: 8px;
          letter-spacing: 2px;
        }

        .order-brand-mark {
          display: grid;
          place-items: center;
          width: 35px;
          height: 35px;
          border-radius: 10px;
          background: var(--order-orange);
          color: white;
        }

        .order-account {
          display: flex;
          align-items: center;
          gap: 14px;
          font-size: 12px;
          font-weight: 700;
        }

        .order-signout {
          padding: 10px 14px;
          border: 0;
          border-radius: 8px;
          background: var(--order-ink);
          color: white;
          text-decoration: none;
          font: inherit;
          cursor: pointer;
        }

        .order-welcome {
          width: min(1240px, 100%);
          margin: 0 auto;
          padding: 55px 0 35px;
        }

        .order-eyebrow {
          color: var(--order-muted);
          font-size: 10px;
          letter-spacing: 1.7px;
          font-weight: 800;
        }

        .order-eyebrow > span {
          display: inline-block;
          width: 7px;
          height: 7px;
          margin-right: 8px;
          border-radius: 50%;
          background: var(--order-orange);
        }

        .order-welcome h1 {
          margin: 18px 0 12px;
          font-size: clamp(42px, 6vw, 72px);
          line-height: 1;
          letter-spacing: -4px;
        }

        .order-welcome h1 em {
          color: var(--order-orange);
          font-family: Georgia, serif;
          font-weight: 500;
        }

        .order-welcome p {
          max-width: 500px;
          color: var(--order-muted);
          font-size: 14px;
          line-height: 1.7;
        }

        .order-layout {
          width: min(1240px, 100%);
          margin: 0 auto;
          display: grid;
          grid-template-columns: minmax(0, 1fr) 340px;
          align-items: start;
          gap: 28px;
        }

        .order-section-heading {
          display: flex;
          align-items: end;
          justify-content: space-between;
          gap: 15px;
          margin-bottom: 20px;
        }

        .order-section-heading h2,
        .cart-heading h2 {
          margin: 8px 0 0;
          font-size: 26px;
          letter-spacing: -1px;
        }

        .order-sample-label {
          color: var(--order-muted);
          font-size: 11px;
        }

        .restaurant-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 12px;
        }

        .restaurant-card {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 8px;
          min-width: 0;
          padding: 17px;
          border: 1px solid #e5ddd4;
          border-radius: 13px;
          background: rgba(255, 255, 255, 0.5);
          color: var(--order-ink);
          text-align: left;
          cursor: pointer;
        }

        .restaurant-selected {
          border: 2px solid var(--order-orange);
          padding: 16px;
          background: white;
        }

        .restaurant-emoji {
          display: grid;
          place-items: center;
          width: 46px;
          height: 46px;
          margin-bottom: 5px;
          border-radius: 12px;
          background: #f1e2d4;
          font-size: 25px;
        }

        .restaurant-name {
          font-size: 14px;
          font-weight: 800;
        }

        .restaurant-category,
        .restaurant-fee {
          color: var(--order-muted);
          font-size: 10px;
          line-height: 1.5;
        }

        .restaurant-fee {
          margin-top: 4px;
          color: var(--order-orange);
          font-weight: 700;
        }

        .menu-heading {
          margin-top: 40px;
        }

        .menu-list {
          border-top: 1px solid #e5ddd4;
        }

        .menu-item {
          display: flex;
          align-items: center;
          gap: 15px;
          padding: 17px 0;
          border-bottom: 1px solid #e5ddd4;
        }

        .menu-emoji {
          display: grid;
          place-items: center;
          flex: 0 0 58px;
          height: 58px;
          border-radius: 13px;
          background: #f1e2d4;
          font-size: 29px;
        }

        .menu-item-info {
          flex: 1;
          min-width: 0;
        }

        .menu-item-info h3 {
          margin: 0 0 5px;
          font-size: 15px;
        }

        .menu-item-info p {
          margin: 0 0 7px;
          color: var(--order-muted);
          font-size: 11px;
          line-height: 1.5;
        }

        .menu-item-info strong {
          font-size: 13px;
        }

        .menu-add-button {
          padding: 10px 13px;
          border: 1px solid #e4d9ce;
          border-radius: 8px;
          background: white;
          color: var(--order-ink);
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
        }

        .group-panel {
          margin-top: 35px;
          padding: 25px;
          border-radius: 15px;
          background: #eee4d8;
        }

        .group-panel h2 {
          margin: 12px 0 8px;
          font-size: 25px;
          letter-spacing: -1px;
        }

        .group-panel > p {
          max-width: 500px;
          color: var(--order-muted);
          font-size: 12px;
          line-height: 1.7;
        }

        .order-primary-button {
          padding: 13px 17px;
          border: 0;
          border-radius: 8px;
          background: var(--order-orange);
          color: white;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
        }

        .order-primary-button:disabled,
        .join-group-row button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .group-code-box {
          display: flex;
          flex-direction: column;
          gap: 5px;
          margin-top: 18px;
          padding: 15px;
          border: 1px dashed #d0b9a6;
          border-radius: 10px;
          background: rgba(255, 255, 255, 0.55);
        }

        .group-code-box span,
        .group-code-box small {
          color: var(--order-muted);
          font-size: 10px;
        }

        .group-code-box strong {
          color: var(--order-orange);
          font-size: 28px;
          letter-spacing: 5px;
        }

        .join-group-row {
          display: flex;
          gap: 8px;
          margin-top: 17px;
        }

        .join-group-row input {
          flex: 1;
          min-width: 0;
          padding: 12px;
          border: 1px solid #d8c9bb;
          border-radius: 8px;
          background: white;
          color: var(--order-ink);
          font: inherit;
          font-size: 12px;
        }

        .join-group-row button {
          padding: 12px 15px;
          border: 0;
          border-radius: 8px;
          background: var(--order-ink);
          color: white;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
        }

        .group-status {
          margin-bottom: 0;
          font-weight: 700;
        }

        .group-participants {
          display: flex;
          justify-content: space-between;
          margin-top: 15px;
          padding-top: 13px;
          border-top: 1px solid #d8c9bb;
          font-size: 12px;
        }

        .shared-group-cart {
          margin-top: 18px;
          padding: 16px;
          border: 1px solid #d8c9bb;
          border-radius: 11px;
          background: rgba(255, 255, 255, 0.58);
        }

        .shared-group-cart-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding-bottom: 12px;
          border-bottom: 1px solid #e5ddd4;
        }

        .shared-group-cart-heading h3 {
          margin: 7px 0 0;
          font-size: 18px;
          letter-spacing: -0.5px;
        }

        .shared-group-cart-heading > strong {
          display: grid;
          place-items: center;
          width: 29px;
          height: 29px;
          border-radius: 50%;
          background: #f1e2d4;
          color: var(--order-orange);
          font-size: 12px;
        }

        .shared-group-cart-list {
          display: grid;
        }

        .shared-group-cart-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 12px 0;
          border-bottom: 1px solid #eee9e2;
          font-size: 11px;
        }

        .shared-group-cart-item-details {
          display: grid;
          gap: 5px;
          min-width: 0;
        }

        .shared-item-added-by {
          color: var(--order-orange) !important;
          font-weight: 700;
        }

        .shared-item-controls {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          flex-wrap: wrap;
          gap: 5px;
        }

        .shared-item-controls button {
          display: grid;
          place-items: center;
          min-width: 25px;
          height: 25px;
          padding: 0 7px;
          border: 1px solid #e5ddd4;
          border-radius: 6px;
          background: white;
          color: var(--order-ink);
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
        }

        .shared-item-controls > span {
          min-width: 14px;
          text-align: center;
          font-weight: 800;
        }

        .shared-item-controls .shared-item-remove {
          width: auto;
          color: #a6422b;
          font-size: 10px;
        }

        .shared-group-cart-item span,
        .shared-cart-empty,
        .shared-cart-footnote {
          color: var(--order-muted);
          font-size: 10px;
          line-height: 1.5;
        }

        .shared-cart-empty {
          margin: 13px 0;
        }

        .shared-group-cart-total {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          margin-top: 12px;
          padding-top: 12px;
          border-top: 1px solid #e5ddd4;
          font-size: 11px;
          font-weight: 800;
        }

        .shared-cart-footnote {
          margin: 10px 0 0;
        }

        .shared-group-cart-delivery {
          margin-top: 8px;
          padding-top: 10px;
          border-top: 1px dashed #d8c9bb;
          font-weight: 500;
        }

        .shared-group-cart-grand-total {
          font-size: 13px;
        }

        .order-cart {
          position: sticky;
          top: 20px;
          padding: 22px;
          border: 1px solid #e5ddd4;
          border-radius: 15px;
          background: white;
        }

        .cart-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding-bottom: 18px;
          border-bottom: 1px solid #eee9e2;
        }

        .cart-count {
          display: grid;
          place-items: center;
          width: 30px;
          height: 30px;
          border-radius: 50%;
          background: #f1e2d4;
          color: var(--order-orange);
          font-size: 12px;
          font-weight: 800;
        }

        .cart-empty {
          padding: 28px 0;
          text-align: center;
        }

        .cart-empty > span {
          font-size: 35px;
        }

        .cart-empty h3 {
          margin: 12px 0 6px;
          font-size: 15px;
        }

        .cart-empty p {
          margin: 0;
          color: var(--order-muted);
          font-size: 11px;
          line-height: 1.6;
        }

        .cart-items {
          padding: 5px 0;
        }

        .cart-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 13px 0;
          border-bottom: 1px solid #eee9e2;
        }

        .cart-item h3 {
          margin: 0 0 5px;
          font-size: 12px;
        }

        .cart-item > div:first-child > span {
          color: var(--order-muted);
          font-size: 10px;
        }

        .quantity-controls {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .quantity-controls button {
          display: grid;
          place-items: center;
          width: 25px;
          height: 25px;
          border: 1px solid #e5ddd4;
          border-radius: 6px;
          background: var(--order-cream);
          cursor: pointer;
        }

        .quantity-controls span {
          min-width: 12px;
          text-align: center;
          font-size: 11px;
          font-weight: 800;
        }

        .cart-delivery-note {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          margin-top: 17px;
          padding: 13px;
          border-radius: 9px;
          background: #f7f3eb;
          font-size: 11px;
        }

        .cart-delivery-note strong {
          text-align: right;
        }

        .cart-split-note {
          color: var(--order-muted);
          font-size: 10px;
          line-height: 1.5;
        }

        .cart-total-row,
        .cart-grand-total {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          padding: 12px 0;
          font-size: 11px;
        }

        .cart-total-row span {
          color: var(--order-muted);
        }

        .cart-grand-total {
          margin-top: 5px;
          padding: 16px 0;
          border-top: 1px solid #eee9e2;
          font-size: 14px;
          font-weight: 800;
        }

        .checkout-button {
          width: 100%;
          margin-top: 5px;
        }

        .cart-disclaimer {
          margin: 12px 0 0;
          color: var(--order-muted);
          font-size: 9px;
          line-height: 1.5;
          text-align: center;
        }

        .order-footer {
          width: min(1240px, 100%);
          margin: 50px auto 0;
          padding-top: 20px;
          border-top: 1px solid #e5ddd4;
          color: var(--order-muted);
          font-size: 10px;
          text-align: center;
        }

        .order-loading {
          padding: 50px;
          text-align: center;
        }

        .restaurant-card,
        .menu-item,
        .order-cart,
        .group-panel {
          transition:
            border-color 180ms ease,
            box-shadow 180ms ease,
            transform 180ms ease,
            background 180ms ease;
        }

        .restaurant-card {
          position: relative;
          overflow: hidden;
          min-height: 188px;
          box-shadow: 0 5px 18px rgba(32, 32, 30, 0.035);
        }

        .restaurant-card:hover {
          transform: translateY(-3px);
          border-color: #e7a18b;
          box-shadow: 0 14px 28px rgba(32, 32, 30, 0.08);
        }

        .restaurant-selected {
          box-shadow: 0 12px 26px rgba(240, 107, 69, 0.12);
        }

        .restaurant-selected::after {
          content: "SELECTED";
          position: absolute;
          top: 12px;
          right: 12px;
          padding: 5px 7px;
          border-radius: 999px;
          background: #fce7de;
          color: #bd4c2c;
          font-size: 8px;
          font-weight: 900;
          letter-spacing: 1px;
        }

        .restaurant-emoji {
          width: 54px;
          height: 54px;
          border-radius: 16px;
          background: linear-gradient(145deg, #f8e9dc, #f0d6c4);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.8);
        }

        .menu-item {
          padding: 20px 14px;
          border-radius: 14px;
        }

        .menu-item:hover {
          background: rgba(255, 255, 255, 0.72);
          border-bottom-color: transparent;
        }

        .menu-emoji {
          background: linear-gradient(145deg, #f8e9dc, #f0d6c4);
          border-radius: 17px;
        }

        .menu-add-button {
          border-color: #f0c7b7;
          color: #c65334;
          transition: transform 160ms ease, background 160ms ease;
        }

        .menu-add-button:hover {
          transform: translateY(-1px);
          background: #fff2ec;
        }

        .group-panel {
          border: 1px solid #e4d5c6;
          background:
            radial-gradient(
              circle at 95% 0%,
              rgba(240, 107, 69, 0.13),
              transparent 34%
            ),
            linear-gradient(135deg, #f1e7db, #eee2d4);
          box-shadow: 0 14px 35px rgba(32, 32, 30, 0.045);
        }

        .order-primary-button {
          box-shadow: 0 7px 16px rgba(240, 107, 69, 0.2);
          transition:
            transform 160ms ease,
            box-shadow 160ms ease,
            background 160ms ease;
        }

        .order-primary-button:hover:not(:disabled) {
          transform: translateY(-2px);
          background: #df5d38;
          box-shadow: 0 12px 22px rgba(240, 107, 69, 0.27);
        }

        .group-code-copy {
          align-self: flex-start;
          margin-top: 7px;
          padding: 8px 11px;
          border: 1px solid #e9c9b8;
          border-radius: 8px;
          background: white;
          color: #bd4c2c;
          font-size: 10px;
          font-weight: 800;
          cursor: pointer;
        }

        .order-cart {
          box-shadow: 0 18px 40px rgba(32, 32, 30, 0.07);
        }

        .cart-empty {
          border-radius: 12px;
          background: #fbf8f3;
        }

        .checkout-mode-label {
          margin: 12px 0 4px;
          color: var(--order-orange);
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1.3px;
        }

        .checkout-added-by {
          display: block;
          margin-top: 4px;
          color: var(--order-orange);
          font-size: 9px;
        }

        .group-item-quantity {
          flex-shrink: 0;
          padding: 7px 9px;
          border-radius: 8px;
          background: #f7f3eb;
          font-size: 11px;
        }

        .checkout-button:disabled {
          opacity: 0.45;
          box-shadow: none;
          cursor: not-allowed;
        }

        .shared-group-cart {
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.75);
        }

        @media (prefers-reduced-motion: reduce) {
          .restaurant-card,
          .menu-item,
          .order-cart,
          .group-panel,
          .menu-add-button,
          .order-primary-button {
            transition: none;
          }
        }

        @media (max-width: 900px) {
          .order-page {
            padding: 0 20px 30px;
          }

          .order-layout {
            grid-template-columns: 1fr;
          }

          .order-cart {
            position: static;
          }
        }

        @media (max-width: 600px) {
          .order-welcome h1 {
            letter-spacing: -2px;
          }

          .restaurant-grid {
            grid-template-columns: 1fr;
          }

          .restaurant-card {
            display: grid;
            grid-template-columns: 48px 1fr;
            align-items: center;
          }

          .restaurant-emoji {
            grid-row: span 3;
            margin: 0;
          }

          .restaurant-fee {
            margin: 0;
          }

          .menu-item {
            gap: 10px;
          }

          .menu-emoji {
            flex-basis: 48px;
            height: 48px;
            font-size: 24px;
          }

          .menu-add-button {
            padding: 9px;
          }

          .group-panel {
            padding: 18px;
          }

          .join-group-row {
            flex-direction: column;
          }

          .order-account {
            gap: 7px;
            font-size: 10px;
          }

          .order-signout {
            padding: 9px;
          }
        }
      `}</style>
    </main>
  );
}