(function () {
  var productCache = {};
  var scheduled = false;
  var syncing = false;
  var syncRequested = false;

  function validText(value) {
    return value != null && String(value).trim() && String(value).toLowerCase() !== "undefined";
  }

  function productHandle(url) {
    var match = String(url || "").match(/\/products\/([^/?#]+)/);
    return match ? match[1] : "";
  }

  function getProduct(handle) {
    if (!handle) return Promise.resolve(null);
    if (!productCache[handle]) {
      var storefrontRoot =
        (window.Shopify && window.Shopify.routes && window.Shopify.routes.root) || "/";
      productCache[handle] = fetch(
        storefrontRoot + "products/" + encodeURIComponent(handle) + ".js",
        {
        credentials: "same-origin",
        }
      )
        .then(function (response) {
          if (!response.ok) return null;
          return response.json();
        })
        .catch(function () {
          return null;
        });
    }
    return productCache[handle];
  }

  function removeUndefined(lineItem) {
    lineItem
      .querySelectorAll(".cart-line-item__product-pre-heading")
      .forEach(function (element) {
        element.remove();
      });

    var walker = document.createTreeWalker(lineItem, NodeFilter.SHOW_TEXT);
    var nodes = [];
    while (walker.nextNode()) {
      if (String(walker.currentNode.nodeValue).trim().toLowerCase() === "undefined") {
        nodes.push(walker.currentNode);
      }
    }
    nodes.forEach(function (node) {
      node.remove();
    });
  }

  function swatchUrl(value) {
    return (
      "/cdn/shop/files/color_" +
      String(value).replace(/\//g, "-").replace(/\s/g, "").toLowerCase() +
      "_swatch_30x.jpg"
    );
  }

  function renderVariants(lineItem, cartItem, product) {
    var details = lineItem.querySelector(".cart-line-item__details-infos");
    if (!details) return;
    var options = Array.isArray(product.options) ? product.options : [];
    var values = Array.isArray(cartItem.variant_options)
      ? cartItem.variant_options
      : [];
    var signature = JSON.stringify([options, values]);
    if (details.getAttribute("data-cart-drawer-variant-signature") === signature) {
      return;
    }
    details.setAttribute("data-cart-drawer-variant-signature", signature);

    details
      .querySelectorAll(".cart-line-item__variant-name-with-color")
      .forEach(function (element) {
        element.remove();
      });

    var price = details.querySelector(".cart-line-item__product-price");

    options
      .map(function (option, index) {
        return {
          name: typeof option === "string" ? option : option && option.name,
          value: values[index],
          index: index,
        };
      })
      .sort(function (first, second) {
        var firstIsColor = String(first.name).toLowerCase() === "color";
        var secondIsColor = String(second.name).toLowerCase() === "color";
        return firstIsColor === secondIsColor
          ? first.index - second.index
          : firstIsColor
          ? -1
          : 1;
      })
      .forEach(function (variantOption) {
      var name = variantOption.name;
      var value = variantOption.value;
      if (!validText(name) || !validText(value) || value === "Default Title") return;

      var isColor = String(name).toLowerCase() === "color";
      var row = document.createElement("div");
      row.className =
        "cart-line-item__variant-name-with-color cart-line-item__variant-name-with-color--option cart-drawer-figma-variant" +
        (isColor ? " cart-line-item__variant-name-with-color--color" : "");

      if (isColor) {
        var swatch = document.createElement("span");
        swatch.className = "cart-line-item__option-swatch-custom cart-drawer-figma-swatch";
        swatch.style.backgroundColor =
          window.CSS && window.CSS.supports("color", value)
            ? value
            : "var(--cart-drawer-swatch-fallback-color)";
        swatch.style.backgroundImage = "url(" + swatchUrl(value) + ")";
        row.appendChild(swatch);
      }

      var label = document.createElement("span");
      label.className = "cart-line-item__variant-name";
      label.textContent = name + ":";
      row.appendChild(label);

      var selectedValue = document.createElement("span");
      selectedValue.className = "cart-line-item__variant-name";
      selectedValue.textContent = value;
      row.appendChild(selectedValue);

      details.insertBefore(row, price || null);
      });
  }

  function syncDrawer() {
    scheduled = false;
    if (syncing) {
      syncRequested = true;
      return;
    }
    var lineItems = Array.prototype.slice.call(
      document.querySelectorAll(".sidecart__contents .cart-line-item")
    );
    if (!lineItems.length) return;
    var pendingLineItems = lineItems.filter(function (lineItem) {
      return lineItem.getAttribute("data-cart-drawer-figma-enhanced") !== "true";
    });
    if (!pendingLineItems.length) return;
    syncing = true;

    pendingLineItems.forEach(removeUndefined);

    var storefrontRoot =
      (window.Shopify && window.Shopify.routes && window.Shopify.routes.root) || "/";
    fetch(storefrontRoot + "cart.js", { credentials: "same-origin" })
      .then(function (response) {
        if (!response.ok) return null;
        return response.json();
      })
      .then(function (cart) {
        if (!cart || !Array.isArray(cart.items)) return;
        var productTasks = [];
        lineItems.forEach(function (lineItem, index) {
          if (lineItem.getAttribute("data-cart-drawer-figma-enhanced") === "true") return;
          var lineItemKey = lineItem.getAttribute("data-cart-item-key");
          var cartItem = lineItemKey
            ? cart.items.find(function (item) { return item.key === lineItemKey; })
            : cart.items[index];
          var link = lineItem.querySelector(".cart-line-item__product-title");
          var handle = cartItem && cartItem.handle;
          if (!handle && link) handle = productHandle(link.getAttribute("href"));
          if (!cartItem || !handle) return;

          productTasks.push(getProduct(handle).then(function (product) {
            if (!product) return;
            renderVariants(lineItem, cartItem, product);
            removeUndefined(lineItem);
            lineItem.setAttribute("data-cart-drawer-figma-enhanced", "true");
          }));
        });
        return Promise.all(productTasks);
      })
      .catch(function () {
        return null;
      })
      .then(function () {
        syncing = false;
        if (syncRequested) {
          syncRequested = false;
          scheduleSync();
        }
      });
  }

  function scheduleSync() {
    if (scheduled) return;
    scheduled = true;
    window.setTimeout(syncDrawer, 50);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", scheduleSync);
  } else {
    scheduleSync();
  }

  function observeDrawer() {
    var sidecart = document.querySelector(".sidecart");
    if (!sidecart) return;

    new MutationObserver(function (mutations) {
      var hasNewLineItem = mutations.some(function (mutation) {
        return Array.prototype.some.call(mutation.addedNodes, function (node) {
          return (
            node.nodeType === Node.ELEMENT_NODE &&
            (node.matches(".cart-line-item") || node.querySelector(".cart-line-item"))
          );
        });
      });

      if (hasNewLineItem) scheduleSync();
    }).observe(sidecart, {
      childList: true,
      subtree: true,
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", observeDrawer);
  } else {
    observeDrawer();
  }
})();
