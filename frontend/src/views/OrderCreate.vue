<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { getCustomers } from "../services/customer.js";
import { getProducts } from '../services/product.js';
import { formatCurrency } from '../utils/format.js';
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome';
import { faBox, faPlus, faTrash } from '@fortawesome/free-solid-svg-icons';
import Alert from '../components/common/Alert.vue';
import QuantityPicker from '../components/common/QuantityPicker.vue';
import { createOrder } from '../services/order.js';
import { useRouter } from 'vue-router';

const router = useRouter();
const search = ref("");
const customers = ref([])
const selectedCustomer = ref("");
const loading = ref(false);
const loadingProduct = ref(false)
const customerError = ref(false);
const orderItems = ref([])
const showModal = ref(false);
const products = ref([]);
const form = reactive({
    name: "",
    email: "",
    phone_number: "",
});

const subTotal = computed(() => {
    return orderItems.value.reduce(
        (total, item) => total + (Number(item.price) * Number(item.quantity)),
        0
    );
});

const taxAmount = computed(() => {
    return Math.ceil((subTotal.value * 0.11) / 100) * 100;
});

const total = computed(() => subTotal.value + taxAmount.value);


const errorMessage = ref("")
const successMessage = ref("")

const productError = ref(false)


function openCreateModal() {
    showModal.value = true;
}

function closeModal() {
    showModal.value = false;
}

async function loadCustomers(page = 1) {
    loading.value = true;
    customerError.value = false;

    try {
        const response = await getCustomers({
            page,
            search: search.value,
        });

        const result = response.data;

        if (!result.success) {
            throw new Error(result.message || "Gagal memuat data pelanggan.");
        }

        customers.value = result.data;

    } catch (error) {
        console.error(
            "Failed to load customers:",
            error.response?.data || error
        );

        customers.value = [];
        customerError.value = true;

    } finally {
        loading.value = false;
    }
}

async function loadProducts(page = 1) {
    loadingProduct.value = true;

    try {
        const response = await getProducts({
            page,
            search: search.value,
        });

        const result = response.data;

        if (!result.success) {
            throw new Error(result.message);
        }

        products.value = result.data;

    } catch (error) {
        console.error(
            "Failed to load products:",
            error.response?.data || error
        );
        productError.value = true
    } finally {
        loadingProduct.value = false;
    }
}


const addProductToOrder = (product) => {
    const existingItem = orderItems.value.find(
        item => item.product_id === product.id
    );

    if (existingItem) {
        if (existingItem.quantity < product.stock) {
            existingItem.quantity++;
        }
        return;
    }

    orderItems.value.push({
        product_id: product.id,
        name: product.name,
        code: product.code,
        price: Number(product.price),
        quantity: 1,
        stock: product.stock,
    });
};

const removeProduct = (productId) => {
    orderItems.value = orderItems.value.filter(
        item => item.product_id !== productId
    );
};

const submitOrder = async () => {
    if (!selectedCustomer.value) {
        errorMessage.value = "Silakan pilih pelanggan.";
        return;
    }

    if (orderItems.value.length === 0) {
        errorMessage.value = "Tambahkan minimal satu produk.";
        return;
    }

    loading.value = true;
    errorMessage.value = "";

    try {
        const payload = {
            customer_id: selectedCustomer.value,
            items: orderItems.value.map(item => ({
                product_id: item.product_id,
                quantity: item.quantity,
            })),
        };

        const response = await createOrder(payload);

        if (!response.success) {
            throw new Error(response.message || "Gagal membuat order.");
        }

        // Reset form
        selectedCustomer.value = "";
        orderItems.value = [];
        router.push({
            path: "/orders",
            query: { success: "Order created successfully." },
        });

    } catch (error) {
        console.error(
            "Failed to create order:",
            error.response?.data || error
        );

        errorMessage.value =
            error.response?.data?.message ||
            "Terjadi kesalahan saat membuat order.";

    } finally {
        loading.value = false;
    }
};

let searchTimeout;

watch(search, () => {
    clearTimeout(searchTimeout);

    searchTimeout = setTimeout(() => {
        loadOrders(1);
    }, 1000);
});

onMounted(() => {
    loadCustomers();
    loadProducts();
})
</script>
<template>
    <div class="p-6 md:p-8 space-y-6">
        <Alert v-if="errorMessage" title="Gagal Membuat Order" type="Error" :message="errorMessage"
            @close="errorMessage = ''" />
        <Alert v-if="successMessage" title="Berhasil" type="Success" :message="successMessage"
            @close="successMessage = ''" />
        <div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-4">
            <!-- col1 -->
            <div>

                <div class="grid grid-rows-1 gap-4">
                    <div class="bg-white rounded-xl border border-gray-100 shadow-sm self-start">
                        <div class="flex flex-col p-4">
                            <div class="px-4 mb-6">
                                <p>Pilih Customer</p>
                                <p class="text-xs text-gray-500 mt-1">Gunakan data customer yang sudah tersimpan.</p>
                            </div>

                            <div class="px-4">
                                <label class="block text-sm font-medium text-gray-700 mb-2">
                                    Customer
                                </label>

                                <div class="relative">
                                    <select v-model="selectedCustomer"
                                        :disabled="loading || customerError || customers.length === 0" class="w-full appearance-none rounded-lg border border-gray-300
                   bg-white px-4 py-3 pr-10 text-sm text-gray-700
                   shadow-sm outline-none transition-all duration-200
                   hover:border-blue-400
                   focus:border-blue-500 focus:ring-4 focus:ring-blue-100
                   disabled:cursor-not-allowed disabled:bg-gray-100
                   disabled:text-gray-400">
                                        <option value="" disabled>
                                            {{
                                                loading
                                                    ? "Memuat data pelanggan..."
                                                    : customerError
                                                        ? "Gagal memuat data pelanggan"
                                                        : customers.length === 0
                                                            ? "Data pelanggan tidak tersedia"
                                                            : "Pilih pelanggan"
                                            }}
                                        </option>

                                        <option v-for="customer in customers" :key="customer.id" :value="customer.id">
                                            {{ customer.name }}
                                        </option>
                                    </select>

                                    <div class="pointer-events-none absolute inset-y-0 right-0
                   flex items-center px-3 text-gray-400">
                                        <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                                                d="m19 9-7 7-7-7" />
                                        </svg>
                                    </div>
                                </div>

                                <p v-if="customerError" class="mt-2 flex items-center gap-1.5 text-xs text-red-500">
                                    <span>Gagal memuat pelanggan. Silakan coba lagi.</span>
                                </p>

                                <p v-else-if="customers.length === 0 && !loading" class="mt-2 text-xs text-gray-500">
                                    Belum ada data pelanggan.
                                </p>
                            </div>

                        </div>

                    </div>
                    <div class="bg-white rounded-xl border border-gray-100 shadow-sm">
                        <div class="flex flex-col p-4">
                            <div class="px-4 mb-6">
                                <p>Produk Pesanan</p>
                                <p class="text-xs text-gray-500 mt-1">Tambahkan beberapa produk dalam satu order
                                    pengiriman.</p>
                            </div>

                            <div>
                                <!-- desktop -->
                                <div class="mt-5 hidden md:block">
                                    <div
                                        class="grid grid-cols-12 gap-3 border-b border-gray-200 px-2 pb-3 text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                                        <div class="col-span-5">Produk</div>
                                        <div class="col-span-2">Harga</div>
                                        <div class="col-span-2">Jumlah</div>
                                        <div class="col-span-2">Subtotal</div>
                                        <div class="col-span-1">Action</div>


                                    </div>

                                    <!-- Empty State -->
                                    <div v-if="orderItems.length === 0" class="py-7 text-center text-xs text-gray-400">
                                        Belum ada produk dalam pesanan.
                                    </div>

                                    <!-- Product Items -->
                                    <div v-for="(item, index) in orderItems" :key="index"
                                        class="grid grid-cols-12 items-center gap-3 border-b border-gray-100 px-2 py-4 text-sm">
                                        <div class="col-span-5">
                                            {{ item.name }}
                                        </div>

                                        <div class="col-span-2 text-gray-600">
                                            {{ formatCurrency(item.price) }}
                                        </div>

                                        <div class="col-span-2">
                                            <QuantityPicker v-model="item.quantity" :min-value="1" />
                                        </div>

                                        <div class="col-span-2 font-medium text-gray-700">
                                            {{ formatCurrency(item.price * item.quantity) }}
                                        </div>

                                        <div class="col-span-1 text-right">
                                            <button type="button" @click="removeProduct(item.product_id)"
                                                class="text-gray-400 hover:text-red-500" title="Hapus produk">
                                                <FontAwesomeIcon :icon="faTrash" />
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <!-- mobile -->
                                <div class="mt-5 space-y-3 md:hidden">
                                    <div v-if="orderItems.length === 0" class="py-7 text-center text-xs text-gray-400">
                                        Belum ada produk dalam pesanan.
                                    </div>

                                    <div v-for="(item, index) in orderItems" :key="index"
                                        class="rounded-lg border border-gray-200 bg-white p-3">

                                        <div class="flex flex-col">
                                            <div class="flex flex-row gap-3 mb-2">
                                                <div
                                                    class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                                                    <FontAwesomeIcon :icon="faBox" />
                                                </div>
                                                <div class="flex flex-col">
                                                    <div class="font-semibold text-sm text-gray-600">{{
                                                        item.name }}
                                                    </div>
                                                    <div class="text-xs text-gray-400 mt-1">Stock {{ item.stock
                                                        }}</div>
                                                </div>

                                            </div>
                                            <div class="flex items-center justify-between gap-4">
                                                <QuantityPicker v-model="item.quantity" :min-value="1" />

                                                <div class="flex items-center gap-4">
                                                    <span class="text-sm font-medium text-gray-700">
                                                        {{ formatCurrency(item.price * item.quantity) }}
                                                    </span>

                                                    <button type="button"
                                                        class="text-gray-400 hover:text-red-600 transition-colors"
                                                        @click="removeProduct(item.product_id)">
                                                        <FontAwesomeIcon :icon="faTrash" />
                                                    </button>
                                                </div>
                                            </div>

                                        </div>
                                    </div>
                                </div>

                                <button type="button" @click="openCreateModal"
                                    class="mt-4 flex items-center gap-2 text-xs font-semibold text-blue-600 hover:text-blue-700">
                                    <FontAwesomeIcon :icon="faPlus"></FontAwesomeIcon> Tambah produk lain
                                </button>
                            </div>
                        </div>

                    </div>
                </div>


            </div>

            <!-- col2 -->
            <div>

                <div class=" bg-white rounded-xl border border-gray-100 shadow-sm p-4">
                    <div class="flex flex-col p-4">
                        <div class="flex flex-col justify-between gap-6">
                            <div class="flex flex-row gap-4 items-center">
                                <FontAwesomeIcon :icon="faBox" class="text-blue-500" />
                                <p class="font-semibold">Ringkasan Order</p>
                            </div>

                            <div class="flex flex-col text-xs">
                                <div class="flex flex-col">
                                    <div class="flex flex-row justify-between">
                                        <p>Subtotal produk </p>
                                        <p>{{ formatCurrency(subTotal) }}</p>
                                    </div>
                                    <div class="flex flex-row justify-between">
                                        <p>Tax Amount </p>
                                        <p>{{ taxAmount ? formatCurrency(taxAmount) : formatCurrency(0) }}</p>
                                    </div>
                                </div>

                            </div>
                            <div class="flex flex-col text-sm font-medium">
                                <div class="flex flex-col">
                                    <div class="flex flex-row justify-between">
                                        <p>Total pembayaran </p>
                                        <p>{{ total ? formatCurrency(total) : formatCurrency(0) }}</p>
                                    </div>
                                </div>

                            </div>
                        </div>

                    </div>
                    <button type="button" @click="submitOrder" :disabled="loading"
                        class="rounded-md bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50 w-full">
                        {{ loading ? "Membuat Order..." : "Create Order" }}
                    </button>

                </div>

            </div>
        </div>

        <!-- Product Modal -->
        <div v-if="showModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            @click.self="closeModal">
            <div class="w-full max-w-xl rounded-xl bg-white shadow-xl">

                <!-- Header -->
                <div class="flex items-start justify-between border-b border-gray-100 px-5 py-4">
                    <div>
                        <h3 class="text-base font-semibold text-gray-800">
                            Pilih Produk
                        </h3>
                        <p class="mt-1 text-xs text-gray-500">
                            Pilih produk yang ingin ditambahkan ke dalam order.
                        </p>
                    </div>

                    <button @click="closeModal" class="text-gray-400 hover:text-gray-700">
                        ✕
                    </button>
                </div>

                <!-- Product List -->
                <div class="max-h-[65vh] space-y-2 overflow-y-auto p-4">

                    <div v-if="loadingProduct" class="py-8 text-center text-sm text-gray-500">
                        Memuat produk...
                    </div>

                    <div v-else-if="productError" class="py-8 text-center text-sm text-red-500">
                        Gagal memuat produk.
                    </div>

                    <div v-else-if="products.length === 0" class="py-8 text-center text-sm text-gray-500">
                        Produk tidak tersedia.
                    </div>

                    <div v-for="product in products" :key="product.id"
                        class="flex items-center justify-between rounded-lg border border-gray-200 p-3 transition hover:border-blue-400">
                        <!-- Product Info -->
                        <div class="flex min-w-0 items-center gap-3">
                            <div
                                class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                                <FontAwesomeIcon :icon="faBox" />
                            </div>

                            <div class="min-w-0">
                                <p class="truncate text-sm font-semibold text-gray-800">
                                    {{ product.name }}
                                </p>

                                <p class="mt-1 text-xs text-gray-400">
                                    {{ product.code }} · Stok {{ product.stock }}
                                </p>
                            </div>
                        </div>

                        <!-- Price & Add Button -->
                        <div class="ml-3 flex shrink-0 items-center gap-3">
                            <div class="text-right">
                                <p class="text-sm font-semibold text-gray-700">
                                    {{ formatCurrency(product.price) }}
                                </p>
                                <p class="text-[10px] text-blue-600">
                                    Pilih produk
                                </p>
                            </div>

                            <button @click="addProductToOrder(product)" :disabled="product.stock <= 0"
                                class="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-lg text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300">
                                <FontAwesomeIcon :icon="faPlus" />
                            </button>
                        </div>
                    </div>

                </div>
            </div>
        </div>

    </div>
</template>