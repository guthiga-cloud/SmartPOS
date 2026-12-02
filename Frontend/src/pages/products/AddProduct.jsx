import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createProduct } from "../../services/productService";
import { useToast } from "../../context/ToastContext";

function AddProduct() {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [product, setProduct] = useState({
    name: "",
    category: "",
    cost_price: "",
    selling_price: "",
    stock_quantity: "",
  });

  const handleChange = (e) => {
    setProduct({
      ...product,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      await createProduct(product);
      showToast("Product Added Successfully", "success");
      navigate("/products");
    } catch (error) {
      console.error(error);
      showToast("Failed to Add Product", "error");
    }
  };

  return (
    <div>
      <h1>Add Product</h1>

      <form onSubmit={handleSubmit}>
        <input
          type="text"
          name="name"
          placeholder="Product Name"
          onChange={handleChange}
        />

        <br />
        <br />

        <input
          type="text"
          name="category"
          placeholder="Category"
          onChange={handleChange}
        />

        <br />
        <br />

        <input
          type="number"
          name="cost_price"
          placeholder="Cost Price"
          onChange={handleChange}
        />

        <br />
        <br />

        <input
          type="number"
          name="selling_price"
          placeholder="Selling Price"
          onChange={handleChange}
        />

        <br />
        <br />

        <input
          type="number"
          name="stock_quantity"
          placeholder="Opening Stock"
          onChange={handleChange}
        />

        <br />
        <br />

        <button type="submit">Save Product</button>
      </form>
    </div>
  );
}

export default AddProduct;
