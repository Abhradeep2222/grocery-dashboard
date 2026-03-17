import { useDeferredValue, useEffect, useReducer, useState } from "react";
import { toast } from "sonner";
import { couponCodes, discountRules, groceryItems } from "../data/groceryData";

const STORAGE_KEY = "grocery-dashboard-state-v1";

const defaultState = {
  cart: {},
  appliedCouponCode: "",
  history: [],
};

function formatCurrency(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function sanitizeCart(cart) {
  if (!cart || typeof cart !== "object") {
    return {};
  }

  const validItemIds = new Set(groceryItems.map((item) => item.id));
  const nextCart = {};

  Object.entries(cart).forEach(([itemId, quantity]) => {
    const normalizedQuantity = Number(quantity);

    if (
      validItemIds.has(itemId) &&
      Number.isFinite(normalizedQuantity) &&
      normalizedQuantity > 0
    ) {
      nextCart[itemId] = Math.floor(normalizedQuantity);
    }
  });

  return nextCart;
}

function createInitialState() {
  if (typeof window === "undefined") {
    return defaultState;
  }

  try {
    const savedState = window.localStorage.getItem(STORAGE_KEY);

    if (!savedState) {
      return defaultState;
    }

    const parsedState = JSON.parse(savedState);

    return {
      cart: sanitizeCart(parsedState.cart),
      appliedCouponCode:
        typeof parsedState.appliedCouponCode === "string" &&
        couponCodes[parsedState.appliedCouponCode]
          ? parsedState.appliedCouponCode
          : "",
      history: [],
    };
  } catch {
    return defaultState;
  }
}

function pushHistory(history, action) {
  const nextHistory = [...history, action];
  return nextHistory.slice(-30);
}

function groceryReducer(state, action) {
  switch (action.type) {
    case "add_to_cart": {
      const nextQuantity = (state.cart[action.itemId] || 0) + 1;

      return {
        ...state,
        cart: {
          ...state.cart,
          [action.itemId]: nextQuantity,
        },
        history: pushHistory(state.history, {
          type: "add",
          itemId: action.itemId,
        }),
      };
    }

    case "remove_from_cart": {
      const currentQuantity = state.cart[action.itemId] || 0;

      if (currentQuantity === 0) {
        return state;
      }

      const nextCart = { ...state.cart };

      if (currentQuantity === 1) {
        delete nextCart[action.itemId];
      } else {
        nextCart[action.itemId] = currentQuantity - 1;
      }

      return {
        ...state,
        cart: nextCart,
        history: pushHistory(state.history, {
          type: "remove",
          itemId: action.itemId,
        }),
      };
    }

    case "remove_item_from_cart": {
      const currentQuantity = state.cart[action.itemId] || 0;

      if (currentQuantity === 0) {
        return state;
      }

      const nextCart = { ...state.cart };
      delete nextCart[action.itemId];

      return {
        ...state,
        cart: nextCart,
        history: pushHistory(state.history, {
          type: "remove_all",
          itemId: action.itemId,
          quantity: currentQuantity,
        }),
      };
    }

    case "clear_cart": {
      const hasItems = Object.keys(state.cart).length > 0;

      if (!hasItems) {
        return state;
      }

      return {
        ...state,
        cart: {},
        history: pushHistory(state.history, {
          type: "clear_cart",
          previousCart: state.cart,
        }),
      };
    }

    case "apply_coupon":
      return {
        ...state,
        appliedCouponCode: action.code,
      };

    case "clear_coupon":
      return {
        ...state,
        appliedCouponCode: "",
      };

    case "undo_last_action": {
      if (state.history.length === 0) {
        return state;
      }

      const lastAction = state.history[state.history.length - 1];
      const nextHistory = state.history.slice(0, -1);
      const nextCart = { ...state.cart };

      if (lastAction.type === "add") {
        const currentQuantity = nextCart[lastAction.itemId] || 0;

        if (currentQuantity <= 1) {
          delete nextCart[lastAction.itemId];
        } else {
          nextCart[lastAction.itemId] = currentQuantity - 1;
        }
      }

      if (lastAction.type === "remove") {
        nextCart[lastAction.itemId] = (nextCart[lastAction.itemId] || 0) + 1;
      }

      if (lastAction.type === "remove_all") {
        nextCart[lastAction.itemId] =
          (nextCart[lastAction.itemId] || 0) + lastAction.quantity;
      }

      if (lastAction.type === "clear_cart") {
        return {
          ...state,
          cart: { ...lastAction.previousCart },
          history: nextHistory,
        };
      }

      return {
        ...state,
        cart: nextCart,
        history: nextHistory,
      };
    }

    default:
      return state;
  }
}

function GroceryDashboard() {
  const [state, dispatch] = useReducer(
    groceryReducer,
    undefined,
    createInitialState,
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("name-asc");
  const [couponInput, setCouponInput] = useState(state.appliedCouponCode);
  const deferredSearchQuery = useDeferredValue(searchQuery);

  useEffect(() => {
    setCouponInput(state.appliedCouponCode);
  }, [state.appliedCouponCode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          cart: state.cart,
          appliedCouponCode: state.appliedCouponCode,
        }),
      );
    } catch {
      // Ignore storage write errors and keep the UI usable.
    }
  }, [state.appliedCouponCode, state.cart]);

  const categories = [...new Set(groceryItems.map((item) => item.category))];
  const normalizedSearch = deferredSearchQuery.trim().toLowerCase();

  const filteredItems = groceryItems.filter((item) => {
    const matchesSearch =
      normalizedSearch === "" ||
      item.name.toLowerCase().includes(normalizedSearch) ||
      item.category.toLowerCase().includes(normalizedSearch);

    const matchesCategory =
      categoryFilter === "all" || item.category === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  const visibleItems = [...filteredItems].sort((leftItem, rightItem) => {
    if (sortOrder === "price-asc") {
      return leftItem.price - rightItem.price;
    }

    if (sortOrder === "price-desc") {
      return rightItem.price - leftItem.price;
    }

    if (sortOrder === "name-desc") {
      return rightItem.name.localeCompare(leftItem.name);
    }

    return leftItem.name.localeCompare(rightItem.name);
  });

  const cartItems = groceryItems
    .filter((item) => state.cart[item.id])
    .map((item) => ({
      ...item,
      quantity: state.cart[item.id],
      lineTotal: state.cart[item.id] * item.price,
    }));

  const totalUnits = cartItems.reduce(
    (total, item) => total + item.quantity,
    0,
  );
  const subtotal = cartItems.reduce((total, item) => total + item.lineTotal, 0);
  const activeThresholdDiscount =
    [...discountRules].reverse().find((rule) => subtotal >= rule.threshold) ||
    null;
  const thresholdDiscount = activeThresholdDiscount
    ? Math.round((subtotal * activeThresholdDiscount.percent) / 100)
    : 0;
  const subtotalAfterThreshold = subtotal - thresholdDiscount;
  const activeCoupon = state.appliedCouponCode
    ? couponCodes[state.appliedCouponCode]
    : null;
  const isCouponEligible = activeCoupon
    ? subtotal >= activeCoupon.minTotal
    : false;
  const couponDiscount =
    activeCoupon && isCouponEligible
      ? Math.round((subtotalAfterThreshold * activeCoupon.percent) / 100)
      : 0;
  const finalTotal = Math.max(subtotalAfterThreshold - couponDiscount, 0);
  const totalSavings = thresholdDiscount + couponDiscount;
  const nextThresholdDiscount =
    discountRules.find((rule) => subtotal < rule.threshold) || null;
  const resetFiltersVisible =
    searchQuery !== "" || categoryFilter !== "all" || sortOrder !== "name-asc";

  function handleApplyCoupon(event) {
    event.preventDefault();

    const normalizedCode = couponInput.trim().toUpperCase();

    if (!normalizedCode) {
      toast.error("Enter a coupon code before applying it.");
      return;
    }

    const coupon = couponCodes[normalizedCode];

    if (!coupon) {
      toast.error("That coupon code is not valid.");
      return;
    }

    if (subtotal < coupon.minTotal) {
      toast.error(
        `${normalizedCode} works on carts above ${formatCurrency(
          coupon.minTotal,
        )}.`,
      );
      return;
    }

    dispatch({ type: "apply_coupon", code: normalizedCode });
    toast.success(`${normalizedCode} applied successfully.`);
  }

  function handleRemoveCoupon() {
    if (!state.appliedCouponCode) {
      return;
    }

    dispatch({ type: "clear_coupon" });
    toast.success("Coupon removed from the cart.");
  }

  function handleUndo() {
    if (state.history.length === 0) {
      return;
    }

    const lastAction = state.history[state.history.length - 1];
    const item = groceryItems.find(
      (groceryItem) => groceryItem.id === lastAction.itemId,
    );

    dispatch({ type: "undo_last_action" });

    if (lastAction.type === "add") {
      toast.success(`${item?.name || "Item"} removed from the cart.`);
      return;
    }

    if (lastAction.type === "remove_all") {
      toast.success(`${item?.name || "Item"} restored in the cart.`);
      return;
    }

    if (lastAction.type === "clear_cart") {
      toast.success("Previous cart restored.");
      return;
    }

    toast.success(`${item?.name || "Item"} added back to the cart.`);
  }

  function handleClearCart() {
    if (cartItems.length === 0) {
      return;
    }

    dispatch({ type: "clear_cart" });
    toast.success("Cart cleared. You can undo this action.");
  }

  return (
    <main className="grocery-app">
      <section className="hero-card">
        <div className="hero-copy">
          <p className="eyebrow">Grocery Item List</p>
          <h1>Build your grocery cart with live pricing and discounts.</h1>
          <p className="hero-text">
            Search products, filter by category, sort by price, apply coupon
            codes, and keep the cart saved even after page reload.
          </p>
        </div>

        <div className="hero-stats">
          <article className="stat-card">
            <span>{cartItems.length}</span>
            <small>Selected products</small>
          </article>
          <article className="stat-card">
            <span>{totalUnits}</span>
            <small>Total units</small>
          </article>
          <article className="stat-card">
            <span>{formatCurrency(finalTotal)}</span>
            <small>Payable amount</small>
          </article>
        </div>
      </section>

      <section className="toolbar-card">
        <label className="field-group">
          <span>Search item</span>
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search by item name or category"
          />
        </label>

        <label className="field-group">
          <span>Filter category</span>
          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
          >
            <option value="all">All categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </label>

        <label className="field-group">
          <span>Sort by price</span>
          <select
            value={sortOrder}
            onChange={(event) => setSortOrder(event.target.value)}
          >
            <option value="name-asc">Name (A-Z)</option>
            <option value="name-desc">Name (Z-A)</option>
            <option value="price-asc">Lowest price first</option>
            <option value="price-desc">Highest price first</option>
          </select>
        </label>

        <button
          type="button"
          className="secondary-button"
          onClick={() => {
            setSearchQuery("");
            setCategoryFilter("all");
            setSortOrder("name-asc");
          }}
          disabled={!resetFiltersVisible}
        >
          Reset filters
        </button>
      </section>

      <section className="content-grid">
        <div className="catalog-section">
          <div className="section-header">
            <div>
              <h2>Available grocery items</h2>
              <p>{visibleItems.length} items match your current filters.</p>
            </div>
          </div>

          {visibleItems.length === 0 ? (
            <div className="empty-state">
              <h3>No grocery items found</h3>
              <p>Change the search text or category filter to see products.</p>
            </div>
          ) : (
            <div className="item-grid">
              {visibleItems.map((item) => {
                const quantity = state.cart[item.id] || 0;

                return (
                  <article className="item-card" key={item.id}>
                    <div className="item-card-top">
                      <span className="item-category">{item.category}</span>
                      {quantity > 0 ? (
                        <span className="item-badge">{quantity} in cart</span>
                      ) : null}
                    </div>

                    <div className="item-card-body">
                      <h3>{item.name}</h3>
                      <p>{item.unit}</p>
                    </div>

                    <div className="item-card-footer">
                      <div className="item-price-block">
                        <strong>{formatCurrency(item.price)}</strong>
                        <span>per unit · {item.unit}</span>
                      </div>

                      {quantity === 0 ? (
                        <button
                          type="button"
                          className="add-btn"
                          onClick={() =>
                            dispatch({ type: "add_to_cart", itemId: item.id })
                          }
                          aria-label={`Add ${item.name} to cart`}
                        >
                          + Add
                        </button>
                      ) : (
                        <div className="qty-stepper">
                          <button
                            type="button"
                            className="qty-btn"
                            onClick={() =>
                              dispatch({
                                type: "remove_from_cart",
                                itemId: item.id,
                              })
                            }
                            aria-label={`Decrease ${item.name}`}
                          >
                            −
                          </button>
                          <span className="qty-count">{quantity}</span>
                          <button
                            type="button"
                            className="qty-btn qty-btn--add"
                            onClick={() =>
                              dispatch({ type: "add_to_cart", itemId: item.id })
                            }
                            aria-label={`Increase ${item.name}`}
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <aside className="summary-section">
          <section className="panel-card">
            <div className="section-header">
              <div>
                <h2>Your cart</h2>
                <p>{totalUnits} units selected</p>
              </div>

              <div className="cart-header-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={handleUndo}
                  disabled={state.history.length === 0}
                >
                  Undo last action
                </button>

                <button
                  type="button"
                  className="secondary-button"
                  onClick={handleClearCart}
                  disabled={cartItems.length === 0}
                >
                  Clear cart
                </button>
              </div>
            </div>

            {cartItems.length === 0 ? (
              <div className="empty-state compact">
                <h3>Cart is empty</h3>
                <p>Add items from the list to calculate the total price.</p>
              </div>
            ) : (
              <div className="cart-list">
                {cartItems.map((item) => (
                  <div className="cart-row" key={item.id}>
                    <div>
                      <h3>{item.name}</h3>
                      <p>
                        {formatCurrency(item.price)} x {item.quantity}
                      </p>
                    </div>

                    <div className="cart-actions">
                      <strong>{formatCurrency(item.lineTotal)}</strong>
                      <div className="mini-controls">
                        <button
                          type="button"
                          className="icon-button"
                          onClick={() =>
                            dispatch({
                              type: "remove_from_cart",
                              itemId: item.id,
                            })
                          }
                          aria-label={`Decrease ${item.name}`}
                        >
                          -
                        </button>
                        <button
                          type="button"
                          className="icon-button"
                          onClick={() =>
                            dispatch({
                              type: "add_to_cart",
                              itemId: item.id,
                            })
                          }
                          aria-label={`Increase ${item.name}`}
                        >
                          +
                        </button>
                        <button
                          type="button"
                          className="icon-button danger"
                          onClick={() =>
                            dispatch({
                              type: "remove_item_from_cart",
                              itemId: item.id,
                            })
                          }
                          aria-label={`Remove ${item.name} from cart`}
                        >
                          x
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="panel-card">
            <div className="section-header">
              <div>
                <h2>Automatic discount</h2>
                <p>
                  Percentage discount is applied once a threshold is crossed.
                </p>
              </div>
            </div>

            <div className="offer-grid">
              {discountRules.map((rule) => (
                <div className="offer-chip" key={rule.threshold}>
                  <strong>{rule.percent}% off</strong>
                  <span>Above {formatCurrency(rule.threshold)}</span>
                </div>
              ))}
            </div>

            {activeThresholdDiscount ? (
              <p className="offer-note success-text">
                Active offer: {activeThresholdDiscount.percent}% off saved you{" "}
                {formatCurrency(thresholdDiscount)}.
              </p>
            ) : (
              <p className="offer-note">
                Add more items to unlock the first automatic discount.
              </p>
            )}

            {nextThresholdDiscount ? (
              <p className="offer-note">
                Add {formatCurrency(nextThresholdDiscount.threshold - subtotal)}{" "}
                more to unlock {nextThresholdDiscount.percent}% off.
              </p>
            ) : (
              <p className="offer-note">
                Highest automatic discount unlocked for the current cart.
              </p>
            )}
          </section>

          <form className="panel-card" onSubmit={handleApplyCoupon}>
            <div className="section-header">
              <div>
                <h2>Coupon code</h2>
                <p>Apply an extra percentage discount on eligible totals.</p>
              </div>

              <button
                type="button"
                className="secondary-button"
                onClick={handleRemoveCoupon}
                disabled={!state.appliedCouponCode}
              >
                Remove coupon
              </button>
            </div>

            <div className="coupon-row">
              <input
                type="text"
                value={couponInput}
                onChange={(event) => setCouponInput(event.target.value)}
                placeholder="Try FRESH5 or SAVE10"
              />
              <button
                type="submit"
                className="primary-button"
                disabled={subtotal === 0}
              >
                Apply
              </button>
            </div>

            <div className="offer-grid">
              {Object.values(couponCodes).map((coupon) => (
                <button
                  type="button"
                  key={coupon.code}
                  className="coupon-chip"
                  onClick={() => setCouponInput(coupon.code)}
                >
                  <strong>{coupon.code}</strong>
                  <span>{coupon.description}</span>
                </button>
              ))}
            </div>

            {activeCoupon && isCouponEligible ? (
              <p className="success-text">
                {activeCoupon.code} is active and saved{" "}
                {formatCurrency(couponDiscount)}.
              </p>
            ) : null}

            {activeCoupon && !isCouponEligible ? (
              <p className="warning-text">
                {activeCoupon.code} is saved, but it needs a subtotal of at
                least {formatCurrency(activeCoupon.minTotal)} to activate again.
              </p>
            ) : null}
          </form>

          <section className="panel-card total-card">
            <h2>Price summary</h2>

            <div className="total-row">
              <span>Subtotal</span>
              <strong>{formatCurrency(subtotal)}</strong>
            </div>
            <div className="total-row">
              <span>Threshold discount</span>
              <strong>-{formatCurrency(thresholdDiscount)}</strong>
            </div>
            <div className="total-row">
              <span>
                Coupon discount
                {activeCoupon && isCouponEligible ? (
                  <span className="applied-coupon-badge">
                    {activeCoupon.code}
                  </span>
                ) : null}
              </span>
              <strong>-{formatCurrency(couponDiscount)}</strong>
            </div>
            <div className="total-row">
              <span>Total savings</span>
              <strong>{formatCurrency(totalSavings)}</strong>
            </div>

            <div className="total-divider" />

            <div className="total-row grand-total">
              <span>Total payable</span>
              <strong>{formatCurrency(finalTotal)}</strong>
            </div>
          </section>
        </aside>
      </section>
    </main>
  );
}

export default GroceryDashboard;
