import { createContext, useContext, useState, useEffect } from "react";

const WishlistContext = createContext();

export const WishlistProvider = ({ children }) => {
  const [wishlist, setWishlist] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const storedWishlist = localStorage.getItem("dealforge_wishlist")

    if (storedWishlist){
      const parsedWishlist = JSON.parse(storedWishlist);

      setWishlist(parsedWishlist)
    }
    setIsLoaded(true);
  }, []);

  const addToWishlist = (game) => {
    const alreadyExists = wishlist.some((item) => item.id === game.id);

    if (!alreadyExists) {
      setWishlist([...wishlist, game]);
    }
  };
  const removeFromWishlist = (game) => {
    setWishlist(wishlist.filter((item) => item.id !== game.id))
  };

  useEffect(() => {
    if(!isLoaded) return;
    const stringifiedWishlist = JSON.stringify(wishlist);

    localStorage.setItem("dealforge_wishlist", stringifiedWishlist)
  }, [wishlist]);

  return (
    <WishlistContext.Provider
      value={{ wishlist, addToWishlist, removeFromWishlist }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => useContext(WishlistContext);
