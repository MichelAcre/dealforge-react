import { createContext, useContext, useState, useEffect } from "react";

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const storedCart = localStorage.getItem("dealforge_cart")

    if (storedCart){
      const parsedCart = JSON.parse(storedCart);

      setCart(parsedCart)
    }
    setIsLoaded(true);
  }, []);

  const addToCart = ({ game, platform }) => {
    const existingItem = cart.find(
      (item) => item.game.id === game.id && item.platform === platform,
    );

    if (existingItem) {
      setCart(
        cart.map((item) => {
          if (item.game.id === game.id && item.platform === platform) {
            return {
              ...item,
              quantity: item.quantity + 1,
            };
          }
          return item;
        }),
      );
    } else {
      setCart([...cart, { game, platform, quantity: 1 }]);
    }
  };
  const removeFromCart = ({game, platform}) => {
    setCart(
      cart.filter(
        (item) => item.game.id !== game.id || item.platform !== platform,
      ),
    );
  };
  const increaseQuantity = ({game, platform}) => {
    setCart(
      cart.map((item) => {
        if (item.game.id === game.id && item.platform === platform) {
          return {
            ...item,
            quantity: item.quantity + 1,
          };
        } else {
          return item;
        }
      }),
    );
  };
  const decreaseQuantity = ({game, platform}) => {
    const gameCurrent = cart.find(
      (item) => item.game.id === game.id && item.platform === platform,
    );

    if (!gameCurrent) return;

      if (gameCurrent.quantity === 1) {
        setCart(
          cart.filter(
            (item) => item.game.id !== game.id || item.platform !== platform,
          ),
        );
      } else {
        setCart(
      cart.map((item) => {
        if (item.game.id === game.id && item.platform === platform) {
          return {
            ...item,
            quantity: item.quantity - 1,
          };
        } else {
          return item;
        }
      }),
    );
      }
  };
  const clearCart = () => {
    setCart([])
  };

  useEffect(() => {
    if(!isLoaded) return;
    const stringifiedCart = JSON.stringify(cart);

    localStorage.setItem("dealforge_cart", stringifiedCart)
  }, [cart]);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        increaseQuantity,
        decreaseQuantity,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
