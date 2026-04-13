// app/context/CartContext.js
"use client";

import { createContext, useState, useEffect, useContext } from 'react';
import { useAuth } from './AuthContext';
import { db } from '../../firebase/config';
import firebase from 'firebase/compat/app';
import { toast } from 'react-hot-toast';

const CartContext = createContext();

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const LOCAL_STORAGE_KEY = 'montaj_cart';

  useEffect(() => {
    // ... your existing useEffect logic for loading/merging cart ...
    let unsubscribe = () => {};

    const initializeCart = async (currentUser) => {
      setLoading(true);
      if (currentUser) {
        const localCart = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) || '[]');
        const cartRef = db.collection('carts').doc(currentUser.uid).collection('items');
        
        if (localCart.length > 0) {
          const batch = db.batch();
          const snapshot = await cartRef.get();
          const firestoreCartMap = new Map(snapshot.docs.map(doc => [doc.id, doc.data()]));

          localCart.forEach(localItem => {
            const itemRef = cartRef.doc(localItem.id);
            const existingItem = firestoreCartMap.get(localItem.id);
            if (existingItem) {
              batch.update(itemRef, { quantityInCart: existingItem.quantityInCart + localItem.quantityInCart });
            } else {
              batch.set(itemRef, { ...localItem, addedAt: firebase.firestore.FieldValue.serverTimestamp() });
            }
          });

          await batch.commit();
          toast.success("Your guest cart has been merged!");
          localStorage.removeItem(LOCAL_STORAGE_KEY);
        }

        unsubscribe = cartRef.onSnapshot(snapshot => {
          const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setCartItems(items);
          setLoading(false);
        });

      } else {
        const localCart = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) || '[]');
        setCartItems(localCart);
        setLoading(false);
      }
    };

    initializeCart(user);

    return () => unsubscribe();
  }, [user]);

  const addToCart = async (book, quantity) => {
    // ... your existing addToCart logic ...
    const newItem = {
      id: book.id,
      name: book.name,
      sellPrice: book.sellPrice || 0,
      discount: book.discount || 0,
      coverUrl: book.coverUrl,
      quantityInCart: quantity,
    };

    if (user) {
      const cartRef = db.collection('carts').doc(user.uid).collection('items').doc(book.id);
      const doc = await cartRef.get();
      if (doc.exists) {
        await cartRef.update({ quantityInCart: firebase.firestore.FieldValue.increment(quantity) });
      } else {
        await cartRef.set({ ...newItem, addedAt: firebase.firestore.FieldValue.serverTimestamp() });
      }
    } else {
      const existingItem = cartItems.find(item => item.id === book.id);
      let updatedCart;
      if (existingItem) {
        updatedCart = cartItems.map(item =>
          item.id === book.id ? { ...item, quantityInCart: item.quantityInCart + quantity } : item
        );
      } else {
        updatedCart = [...cartItems, newItem];
      }
      setCartItems(updatedCart);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedCart));
    }
    toast.success(`'${book.name}' added to cart!`);
  };

  const updateQuantity = async (bookId, newQuantity) => {
    // ... your existing updateQuantity logic ...
    if (newQuantity < 1) {
      removeFromCart(bookId);
      return;
    }

    if (user) {
      const itemRef = db.collection('carts').doc(user.uid).collection('items').doc(bookId);
      await itemRef.update({ quantityInCart: newQuantity });
    } else {
      const updatedCart = cartItems.map(item =>
        item.id === bookId ? { ...item, quantityInCart: newQuantity } : item
      );
      setCartItems(updatedCart);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedCart));
    }
  };

  const removeFromCart = async (bookId) => {
    // ... your existing removeFromCart logic ...
    if (user) {
      await db.collection('carts').doc(user.uid).collection('items').doc(bookId).delete();
    } else {
      const updatedCart = cartItems.filter(item => item.id !== bookId);
      setCartItems(updatedCart);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedCart));
    }
    toast.success("Item removed from cart.");
  };
  
  // --- CORRECTED FUNCTION ---
  const clearCart = async () => {
    if (user) {
        // For logged-in users, just modify the database.
        // The 'onSnapshot' listener in useEffect will handle updating the state.
        const cartRef = db.collection('carts').doc(user.uid).collection('items');
        const snapshot = await cartRef.get();

        if (snapshot.empty) {
          return; // Cart is already empty, no need to do anything.
        }

        const batch = db.batch();
        snapshot.docs.forEach(doc => {
            batch.delete(doc.ref);
        });
        await batch.commit(); 
        
    } else {
        // For guests, we must update the state and local storage manually.
        setCartItems([]); 
        localStorage.removeItem(LOCAL_STORAGE_KEY);
    }
  };

  const value = { cartItems, loading, addToCart, updateQuantity, removeFromCart, clearCart };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);