let currentPage = 1;
let totalPages = 1;
const limit = 10;

const productsContainer = document.querySelector("#products");
const paginationContainer = document.querySelector("#pagination");
const prevButton = paginationContainer.querySelector("button:first-child");
const nextButton = paginationContainer.querySelector("button:last-child");
const pageIndicator = paginationContainer.querySelector(".page-info");

async function fetchProducts(page) {
  const response = await fetch(`https://http-api-1.zavhorodnii.org/api/products?page=${page}&limit=${limit}`)

  if (!response.ok) {
    throw new Error("Error loading page");
  }

  const data = await response.json();

  renderProducts(data.data);

  if (data.pagination) {
    currentPage = data.pagination.page;
    totalPages = data.pagination.totalPages;
  }

  updatePagination();
}

function renderProducts(products) {

  productsContainer.replaceChildren();

  for (const product of products) {
    const article = document.createElement("article");
    article.className = "product";

    if (product.is_featured === 1) {
      article.classList.add("featured");
    }

    const isOutOfStock = product.stock_quantity === 0;
    if (isOutOfStock) {
      article.classList.add("out-of-stock");
    }

    const imageDiv = document.createElement("div");
    imageDiv.className = "product-image";

    if (product.is_featured === 1) {
      const featuredTag = document.createElement("span");
      featuredTag.className = "tag";
      featuredTag.textContent = "Featured";
      imageDiv.appendChild(featuredTag);
    }

    if (product.sale_price !== null && product.sale_price < product.price) {
      const saleTag = document.createElement("span");
      saleTag.className = "tag tag-sale";
      const discountPercent = Math.round(((product.price - product.sale_price) / product.price) * 100);
      saleTag.textContent = `-${discountPercent}%`;
      imageDiv.appendChild(saleTag);
    }

    if (isOutOfStock) {
      const soldOutTag = document.createElement("span");
      soldOutTag.className = "tag tag-muted";
      soldOutTag.textContent = "Sold out";
      imageDiv.appendChild(soldOutTag);
    }

    article.appendChild(imageDiv);

    const bodyDiv = document.createElement("div")
    bodyDiv.className = "product-body";

    const title = document.createElement("h2");
    title.className = "product-title";
    title.textContent = product.name;
    bodyDiv.appendChild(title);

    const desc = document.createElement("p")
    desc.className = "product-desc";
    desc.textContent = product.description;
    bodyDiv.appendChild(desc);

    const meta = document.createElement("p");
    meta.className = "product-meta";
    meta.textContent = `★ ${product.rating_average} (${product.rating_count}) · ${isOutOfStock ? 'Out of stock' : `In stock: ${product.stock_quantity}`}`;
    bodyDiv.appendChild(meta);

    const footerDiv = document.createElement("div")
    footerDiv.className = "product-footer"

    const priceP = document.createElement("p");
    priceP.className = "price";

    if (product.sale_price !== null && product.sale_price < product.price) {
      const oldPriceSpan = document.createElement("span");
      oldPriceSpan.className = "old-price";
      oldPriceSpan.textContent = `$${product.price.toFixed(2)}`;

      const saleSpan = document.createElement("span");
      saleSpan.className = "sale";
      saleSpan.textContent = `$${product.sale_price.toFixed(2)}`;

      priceP.appendChild(oldPriceSpan);
      priceP.appendChild(document.createTextNode(" "));
      priceP.appendChild(saleSpan);
    }
    else {
      priceP.textContent = `$${product.price.toFixed(2)}`;
    }
    footerDiv.appendChild(priceP);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-primary btn-sm";

    if (isOutOfStock) {
      btn.disabled = true;
      btn.textContent = "Add to cart";
    }
    else {
      btn.textContent = "Add to cart";
    }

    footerDiv.appendChild(btn);

    bodyDiv.appendChild(footerDiv);
    article.appendChild(bodyDiv);

    productsContainer.appendChild(article);

  }
}

function updatePagination() {
  prevButton.disabled = currentPage <= 1;
  nextButton.disabled = currentPage >= totalPages;

  if (pageIndicator) {
    pageIndicator.textContent = `Page ${currentPage} of ${totalPages}`;
  }
}

prevButton.addEventListener("click", () => {
  if (currentPage > 1) {
    currentPage--;
    fetchProducts(currentPage);
  }
});

nextButton.addEventListener("click", () => {
  if (currentPage < totalPages) {
    currentPage++;
    fetchProducts(currentPage);
  }
})

fetchProducts(currentPage);

