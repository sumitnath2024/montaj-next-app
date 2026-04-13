import { db } from "@/firebase/config"; // Make sure this path is correct
import { doc, getDoc } from "firebase/firestore";

// This function gets a single book's data from Firestore using its ID
export async function getBookData(id) {
  try {
    const bookDocRef = doc(db, 'book_inventory', id);
    const bookDoc = await getDoc(bookDocRef);

    if (bookDoc.exists()) {
      // Return the book data
      return {
        id: bookDoc.id,
        ...bookDoc.data()
      };
    } else {
      // Book not found
      return null;
    }
  } catch (error) {
    console.error("Error fetching book:", error);
    return null;
  }
}