import "server-only";
import { readCategories } from "./managed-categories";
import { CatalogueError, changeCatalogue } from "./cloud-catalogue";
import { getWorkspace, transactWorkspace } from "./firebase-workspace";
export async function getFirebaseProducts() { return (await getWorkspace()).products; }
export async function writeFirebaseProducts(command: unknown) {
  const {data}=await transactWorkspace(current=>{
    const products=changeCatalogue(current.products,command);
    const categories=readCategories(current.categories,current.products);
    if(products.some(product=>!categories.some(category=>category.id===product.category)))throw new CatalogueError("Choose a saved category before saving this product.");
    return {data:{...current,products},result:null};
  });
  return data.products;
}
