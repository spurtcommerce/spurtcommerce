/*
* Spurtcommerce
* https://www.spurtcommerce.com
* Copyright (c) 2023  Spurtcommerce E-solutions Private Limited
* Author Spurtcommerce E-solutions Private Limited <support@spurtcommerce.com>
* Licensed under the MIT license.
*/

import 'reflect-metadata';
import { Get, QueryParam, Post, Body, JsonController, Authorized, Res, Param, Delete, Req, Put, UseBefore } from 'routing-controllers';
import { ProductService } from '../../core/services/ProductService';
import { SkuService } from '../../core/services/SkuService';
import { ProductImageService } from '../../core/services/ProductImageService';
import { VariantValueService } from '../../core/services/VariantValueService';
import { ProductVarientService } from '../../core/services/ProductVarientService';
import { ProductVarientOptionDetailService } from '../../core/services/ProductVarientOptionDetailService';
import { ProductVarientOptionImageService } from '../../core/services/ProductVarientOptionImageService';
import { ProductVarientOptionService } from '../../core/services/ProductVarientOptionService';
import { instanceToPlain } from 'class-transformer';
import { ProductVarient } from '../../core/models/ProductVarient';
import { ProductVarientOptionImage } from '../../core/models/ProductVarientOptionImage';
import { Sku } from '../../core/models/SkuModel';
import { ProductVarientOption } from '../../core/models/ProductVarientOption';
import { ProductVarientOptionDetail } from '../../core/models/ProductVarientOptionDetail';
import { UpdateProductVariantRequest as UpdateProductRequest } from './requests/UpdateProductVariantRequest';
import { UpdateStockRequest } from './requests/UpdateStockRequest';
import { OrderProductService } from '../../core/services/OrderProductService';
import { CheckAddonMiddleware } from '../../core/middlewares/AddonValidationMiddleware';
import { ProductDiscountService } from '../../core/services/ProductDiscountService';
import { ProductSpecialService } from '../../core/services/ProductSpecialService';
import { ProductDiscount } from '../../core/models/ProductDiscount';
import { ProductSpecial } from '../../core/models/ProductSpecial';
import { In } from 'typeorm';
import { Service } from 'typedi';

@Service()
@UseBefore(CheckAddonMiddleware)
@JsonController('/product-variant')
export class ProductVariantsController {
    constructor(
        private productService: ProductService,
        private skuService: SkuService,
        private productVarientService: ProductVarientService,
        private productImageService: ProductImageService,
        private productVarientOptionDetailService: ProductVarientOptionDetailService,
        private productVarientOptionImageService: ProductVarientOptionImageService,
        private productVarientOptionService: ProductVarientOptionService,
        private varientsValueService: VariantValueService,
        private orderProductService: OrderProductService,
        private productDiscountService: ProductDiscountService,
        private productSpecialService: ProductSpecialService
    ) {
        // ----
    }

    // Product Variant Product List API
    /**
     * @api {Get} /api/product-variant Product Variant Product List API
     * @apiGroup Product
     * @apiHeader {String} Authorization
     * @apiParam (Request body) {Number} limit limit
     * @apiParam (Request body) {Number} offset offset
     * @apiParam (Request body) {String} keyword keyword
     * @apiParam (Request body) {String} sku sku
     * @apiParam (Request body) {String} status status
     * @apiParam (Request body) {Number} price=1/2 if 1-> asc 2-> desc
     * @apiParam (Request body) {Number} count count in number or boolean
     * @apiSuccessExample {json} Success
     * HTTP/1.1 200 OK
     * {
     *      "status": "1"
     *      "message": "Successfully get product list",
     *      "data":{
     *      "productId" : 1,
     *      "sku" : "",
     *      "name" : "",
     *      "quantity" : "",
     *      "price": "",
     *      "isFeatured" : 1,
     *      "todayDeals" : "",
     *      "productSlug" : "",
     *      "containerName" : "",
     *      "defaultImage": ""
     *      "skuId": 1,
     *      "sku" : "",
     *      "price" : 1,
     *      "modifiedPrice" : "",
     *      "productDiscount" : 1,
     *      "productSpecial": ""
     *      }
     * }
     * @apiSampleRequest /api/product-variant
     * @apiErrorExample {json} productList error
     * HTTP/1.1 500 Internal Server Error
     */
    @Get()
    // @Authorized(['admin', 'variant-product-list'])
    public async productList(
        @QueryParam('limit') limit: number,
        @QueryParam('offset') offset: number,
        @QueryParam('keyword') keyword: string,
        @QueryParam('sku') sku: string,
        @QueryParam('status') status: string,
        @QueryParam('productType') productType: string,
        @QueryParam('productName') productName: string,
        @QueryParam('price') price: number,
        @QueryParam('count') count: number | boolean,
        @Res() response: any
    ): Promise<any> {
        const select = [
            'Product.productId as productId',
            'Product.sku as sku',
            'Product.name as name',
            'Product.quantity as quantity',
            'Product.price as price',
            'Product.isFeatured as isFeatured',
            'Product.todayDeals as todayDeals',
            'Product.productSlug as productSlug',
            'Product.isActive as isActive',
            '(SELECT pi.image as image FROM product_image pi WHERE pi.product_id = Product.productId AND pi.default_image = 1 LIMIT 1) as image',
            '(SELECT pi.container_name as containerName FROM product_image pi WHERE pi.product_id = Product.productId AND pi.default_image = 1 LIMIT 1) as containerName',
            '(SELECT pi.default_image as defaultImage FROM product_image pi WHERE pi.product_id = Product.productId AND pi.default_image = 1 LIMIT 1) as defaultImage',
            '(SELECT id as skuId FROM sku WHERE sku.id = Product.skuId) AS skuId',
            '(SELECT sku.sku_name as sku FROM sku WHERE sku.id = skuId) as sku',
            '(SELECT sku.price as price FROM sku WHERE sku.id = skuId) as price',
            '(SELECT sku.price as price FROM sku WHERE sku.id = skuId) as modifiedPrice',
            '(SELECT price FROM product_discount pd2 WHERE pd2.product_id = Product.product_id AND pd2.sku_id = skuId AND ((pd2.date_start <= CURDATE() AND  pd2.date_end >= CURDATE())) ' +
            ' ORDER BY pd2.priority ASC, pd2.price ASC LIMIT 1) AS productDiscount',
            '(SELECT price FROM product_special ps WHERE ps.product_id = Product.product_id AND ps.sku_id = skuId AND ((ps.date_start <= CURDATE() AND ps.date_end >= CURDATE()))' + ' ' + 'ORDER BY ps.priority ASC, ps.price ASC LIMIT 1) AS productSpecial',
        ];
        const relations = [];
        const whereConditions = [];
        if (sku) {
            whereConditions.push({
                name: 'Product.sku',
                op: 'like',
                value: sku,
            });
        }
        if (status) {
            whereConditions.push({
                name: 'Product.isActive',
                op: 'and',
                value: status,
            });
        }

        const searchConditions = [];
        if (keyword) {
            searchConditions.push(
                {
                    name: ['Product.name', 'Product.sku', 'Product.price'],
                    value: keyword,
                });
        }
        if (productName?.trim()) {
            searchConditions.push(
                {
                    name: ['Product.name'],
                    value: productName,
                }
            );
        }
        const sort = [];
        if (+price && price === 1) {
            sort.push({
                name: 'Product.price',
                order: 'ASC',
            });
        } else if (+price && price === 2) {
            sort.push({
                name: 'Product.price',
                order: 'DESC',
            });
        } else {
            sort.push({
                name: 'Product.createdDate',
                order: 'DESC',
            });
        }
        const productLists: any = await this.productService.listByQueryBuilder(limit, offset, select, whereConditions, searchConditions, relations, [], sort, false, true);
        if (count) {
            const productListCount: any = await this.productService.listByQueryBuilder(limit, offset, select, whereConditions, searchConditions, relations, [], sort, true, true);
            return response.status(200).send({
                status: 1,
                message: 'Successfully got product variant list count.',
                data: productListCount,
            });
        }
        const productList = productLists.map(async (value: any) => {
            const temp: any = value;
            const variant = await this.productVarientOptionService.variantCount(temp.productId);
            temp.variantCount = variant;
            if (value.productSpecial !== null) {
                temp.pricerefer = value.productSpecial;
                temp.flag = 1;
            } else if (value.productDiscount !== null) {
                temp.pricerefer = value.productDiscount;
                temp.flag = 0;
            } else {
                temp.pricerefer = '';
                temp.flag = '';
            }
            return temp;
        });
        const results = await Promise.all(productList);

        const successResponse: any = {
            status: 1,
            message: 'Successfully got product variant list. ',
            data: instanceToPlain(results),
        };
        return response.status(200).send(successResponse);
    }
    // Product Variants Product Detail API
    /**
     * @api {Get} /api/product-variant/product/:id Product Variants Product Detail API
     * @apiGroup Product
     * @apiHeader {String} Authorization
     * @apiSuccessExample {json} Success
     * HTTP/1.1 200 OK
     * {
     *      "status": "1"
     *      "message": "Successfully get product variant detail.",
     *      "data": {
     *      "productId": 1,
     *      "productName": "",
     *      "productImage": [
     *        {
     *          "productId": 1,
     *          "image": "",
     *          "containerName": "",
     *          "defaultImage": ""
     *        }
     *      ],
     *      "productVariants": [
     *        {
     *          "id": 1,
     *          "variantId": 1,
     *          "productId": 1
     *        }
     *      ],
     *      "productVariantList": [
     *        {
     *          "id": 1,
     *          "productId": 1,
     *          "skuId": 1,
     *          "varientName": "",
     *          "isActive": 1,
     *          "createdDate": "",
     *          "availedVarient": "",
     *          "skuName": "",
     *          "price": "",
     *          "quantity": 1,
     *          "isActive": 1,
     *          "outOfStockThreshold": "",
     *          "notifyMinQuantity": 1,
     *          "minQuantityAllowedCart": 1,
     *          "maxQuantityAllowedCart": 1,
     *          "enableBackOrders": "",
     *          "vendorId": 1,
     *          "optionImage": [
     *            {
     *              "id": 1,
     *              "image": "",
     *              "containerName": "",
     *              "defaultImage": ""
     *            }
     *          ],
     *          "productVarientOptionDetails": [
     *            {
     *              "id": 1,
     *              "productVarientOptionId": 1,
     *              "variantValueId": 1,
     *              "productVariantId": 1,
     *              "value": ""
     *            }
     *          ],
     *          "discountPrice": [
     *            {
     *              "id": 1,
     *              "discount": 1
     *            }
     *          ],
     *          "specialPrice": [
     *            {
     *              "id": 1,
     *              "specialPrice": ""
     *            }
     *          ]
     *        }
     *      ]
     *    }
     * }
     * @apiSampleRequest /api/product-variant/product/:id
     * @apiErrorExample {json} productDetail error
     * HTTP/1.1 500 Internal Server Error
     */
    @Get('/product/:id')
    @Authorized(['admin', 'product-variant-detail'])
    public async productDetail(@Param('id') id: number, @Res() response: any): Promise<any> {
        const productDetail: any = await this.productService.findOne({
            where: { productId: id },
        });
        if (!productDetail) {
            return response.status(400).send({
                status: 0,
                message: 'Invalid Product Id..!',
            });
        }
        const productDetails: any = instanceToPlain(productDetail);
        productDetails.productImage = await this.productImageService.findAll({
            select: ['productId', 'image', 'containerName', 'defaultImage'],
            where: {
                productId: productDetail.productId,
            },
            order: {
                sortOrder: 'ASC',
            },
        });
        productDetails.productVariants = await this.productVarientService.findAll({
            select: ['id', 'variantId', 'productId'],
            where: { productId: productDetail.productId },
        });
        productDetails.hasOrder = await this.orderProductService.findOne({ where: { productId: productDetail.productId } });
        productDetails.productVariantList = await this.productVarientOptionService.findAll({
            select: ['id', 'productId', 'skuId', 'varientName', 'isActive', 'createdDate'],
            where: { productId: productDetail.productId },
        }).then((val) => {
            const productVarList = val.map(async (value: any) => {
                const temp: any = value;
                const sku = await this.skuService.findOne({
                    select: ['id', 'skuName', 'price', 'isActive', 'quantity', 'outOfStockThreshold', 'notifyMinQuantity', 'minQuantityAllowedCart', 'maxQuantityAllowedCart', 'enableBackOrders', 'vendorId'],
                    where: { id: value.skuId },
                });
                const orderProducts = await this.orderProductService.findVariantSku(sku.skuName);
                if (orderProducts.length !== 0) {
                    Object.assign(temp, { availedVarient: 1 });
                } else {
                    Object.assign(temp, { availedVarient: 0 });
                }
                const image = await this.productVarientOptionImageService.findAll({
                    select: ['id', 'image', 'containerName', 'defaultImage', 'productVarientOptionId'],
                    where: { productVarientOptionId: value.id },
                    order: {
                        sortOrder: 'ASC',
                    },
                });
                const productVarientOptionDetails = await this.productVarientOptionDetailService.findAll({
                    select: ['id', 'productVarientOptionId', 'variantValueId', 'productVariantId'],
                    where: { productVarientOptionId: value.id },
                }).then((varientValue) => {
                    const varientValueList = varientValue.map(async (vv: any) => {
                        const tempValue: any = vv;
                        const varientValueData = await this.varientsValueService.findOne({
                            select: ['id', 'value', 'variantId'],
                            where: { id: vv.variantValueId },
                        });
                        tempValue.value = (varientValueData) ? varientValueData.value : '';
                        return tempValue;
                    });
                    const rslt = Promise.all(varientValueList);
                    return rslt;
                });
                const discountPrice = await this.productDiscountService.findAll({ where: { skuId: value.skuId } });
                const specialPrice = await this.productSpecialService.findAll({ where: { skuId: value.skuId } });
                temp.skuName = sku.skuName;
                temp.price = sku.price;
                temp.quantity = sku.quantity;
                temp.isActive = sku.isActive;
                temp.outOfStockThreshold = sku.outOfStockThreshold;
                temp.notifyMinQuantity = sku.notifyMinQuantity;
                temp.minQuantityAllowedCart = sku.minQuantityAllowedCart;
                temp.maxQuantityAllowedCart = sku.maxQuantityAllowedCart;
                temp.enableBackOrders = sku.enableBackOrders;
                temp.vendorId = sku.vendorId;
                temp.optionImage = image;
                temp.productVarientOptionDetails = productVarientOptionDetails;
                temp.discountPrice = discountPrice;
                temp.specialPrice = specialPrice;
                return temp;
            });
            const resultData = Promise.all(productVarList);
            return resultData;
        });
        const successResponse: any = {
            status: 1,
            message: 'Successfully get product variant detail.',
            data: productDetails,
        };
        return response.status(200).send(successResponse);
    }
    // Product Varient Inventory List API
    /**
     * @api {Get} /api/product-variants/inventory Product Varient Inventory List API
     * @apiGroup Product
     * @apiHeader {String} Authorization
     * @apiParam (Request body) {Number} limit limit
     * @apiParam (Request body) {Number} offset offset
     * @apiParam (Request body) {String} keyword keyword
     * @apiParam (Request body) {String} sku sku
     * @apiParam (Request body) {String} status status
     * @apiParam (Request body) {Number} price=1/2 if 1->asc 2->desc
     * @apiParam (Request body) {Number} count count in number or boolean
     * @apiSuccessExample {json} Success
     * HTTP/1.1 200 OK
     * {
     *      "status": "1"
     *      "message": "Successfully get product list",
     *      "data":{
     *      "productId" : 1,
     *      "sku" : "",
     *      "name" : "",
     *      "quantity" : 1,
     *      "price": 1,
     *      "productSlug" : "",
     *      "isActive" : 1,
     *      "hasStock": ""
     *      "hasTirePrice": "",
     *      "outOfStockThreshold" : "",
     *      "notifyMinQuantity" : 1,
     *      "minQuantityAllowedCart" : 1,
     *      "maxQuantityAllowedCart" : 1,
     *      "enableBackOrders": ""
     *      "modifiedDate" : "",
     *      "isSimplified" : 1,
     *      "skuId": 1
     *      }
     * }
     * @apiSampleRequest /api/product-variants/inventory
     * @apiErrorExample {json} productList error
     * HTTP/1.1 500 Internal Server Error
     */
    @Get('/inventory')
    @Authorized(['admin', 'product-variant-inventory-list'])
    public async productVarientInventoryList(@QueryParam('limit') limit: number, @QueryParam('offset') offset: number, @QueryParam('keyword') keyword: string, @QueryParam('sku') sku: string, @QueryParam('status') status: string, @QueryParam('price') price: number, @QueryParam('count') count: number | boolean, @Res() response: any): Promise<any> {
        const select = ['productId', 'sku', 'name', 'quantity', 'price', 'productSlug', 'isActive', 'hasStock', 'hasTirePrice', 'outOfStockThreshold', 'notifyMinQuantity', 'minQuantityAllowedCart', 'maxQuantityAllowedCart', 'maxQuantityAllowedCart', 'enableBackOrders', 'modifiedDate', 'isSimplified', 'isSpecification', 'skuId'];
        const whereConditions = [
            {
                name: 'name',
                op: 'like',
                value: keyword,
            }, {
                name: 'sku',
                op: 'like',
                value: sku,
            }, {
                name: 'isActive',
                op: 'like',
                value: status,
            }, {
                name: 'isSimplified',
                op: 'where',
                value: 0,
            },
        ];
        const productLists: any = await this.productService.list(limit, offset, select, [], whereConditions, 0, price, count);
        if (count) {
            const successRes: any = {
                status: 1,
                message: 'Successfully got count.',
                data: productLists,
            };
            return response.status(200).send(successRes);
        }
        const promise = productLists.map(async (result: any) => {
            let skuValue = undefined;
            skuValue = await this.productVarientOptionService.findSkuForProductVarient(result.productId);
            const temp: any = result;
            temp.skuValue = skuValue;
            return temp;
        });
        const value = await Promise.all(promise);
        const successResponse: any = {
            status: 1,
            message: 'Successfully got the complete product list.',
            data: value,
        };
        return response.status(200).send(successResponse);
    }
    // Update stock  API
    /**
     * @api {Put} /api/product-variants/stock Update Stock API
     * @apiGroup Product
     * @apiHeader {String} Authorization
     * @apiParam (Request body) {number} productId productId
     * @apiParam (Request body) {number} [hasStock] send 0 or 1
     * @apiParam (Request body) {object} [productStock]
     * @apiParam (Request body) {number} productStock.skuId skuId
     * @apiParam (Request body) {number} productStock.outOfStockThreshold for setting out of stock threshold
     * @apiParam (Request body) {number} productStock.notifyMinQuantity notifyMinQuantity
     * @apiParam (Request body) {number} productStock.minQuantityAllowedCart  minQuantityAllowedCart
     * @apiParam (Request body) {number} productStock.maxQuantityAllowedCart maxQuantityAllowedCart
     * @apiParam (Request body) {number} productStock.enableBackOrders enableBackOrders
     * @apiParamExample {json} Input
     * {
     *      "hasStock" : "",
     *      "productId" : 1,
     *      "productStock": [{
     *      "skuId" : 1,
     *      "outOfStockThreshold" : "",
     *      "notifyMinQuantity" : 1,
     *      "minQuantityAllowedCart" : 1,
     *      "maxQuantityAllowedCart" : 1,
     *      "enableBackOrders" : "",
     *      }]
     * }
     * @apiSuccessExample {json} Success
     * HTTP/1.1 200 OK
     * {
     *      "message": "Successfully updated stock .",
     *      "status": "1",
     *      "data": {
     *      "productId": 1,
     *      "hasStock": "",
     *         }
     * }
     * @apiSampleRequest /api/product-variants/stock
     * @apiErrorExample {json} manageStock error
     * HTTP/1.1 500 Internal Server Error
     */
    @Put('/stock')
    @Authorized(['admin', 'stock-update'])
    public async manageStock(@Body({ validate: true }) updateStock: UpdateStockRequest, @Res() response: any): Promise<any> {
        const product = await this.productService.findOne({
            where: {
                productId: updateStock.productId,
            },
        });
        if (!product) {
            const errorResponse: any = {
                status: 0,
                message: 'Invalid product Id.',
            };
            return response.status(400).send(errorResponse);
        }
        product.hasStock = updateStock.hasStock;
        const productStock = updateStock.productStock;
        const valArr: any = [];
        for (const value of productStock) {
            const sku = await this.skuService.findOne({
                where: {
                    id: value.skuId,
                },
            });
            if (!sku) {
                const errorResponse: any = {
                    status: 0,
                    message: 'Invalid sku Id.',
                };
                return response.status(400).send(errorResponse);
            }
            if (sku.quantity < value.outOfStockThreshold) {
                const errorResponse: any = {
                    status: 0,
                    message: 'outOfStockThreshold should be less than original quantity.',
                };
                return response.status(400).send(errorResponse);
            }
            sku.outOfStockThreshold = value.outOfStockThreshold ? value.outOfStockThreshold : sku.outOfStockThreshold;
            sku.notifyMinQuantity = value.notifyMinQuantity ? value.notifyMinQuantity : sku.notifyMinQuantity;
            sku.minQuantityAllowedCart = value.minQuantityAllowedCart ? value.minQuantityAllowedCart : sku.minQuantityAllowedCart;
            sku.maxQuantityAllowedCart = value.maxQuantityAllowedCart ? value.maxQuantityAllowedCart : sku.maxQuantityAllowedCart;
            sku.enableBackOrders = value.enableBackOrders ? value.enableBackOrders : sku.enableBackOrders;
            sku.backOrderStockLimit = value.backOrderStockLimit ? value.backOrderStockLimit : sku.backOrderStockLimit;
            valArr.push(sku);
        }
        await this.skuService.create(valArr);
        const productValue = await this.productService.create(product);
        if (productValue) {
            const successResponse: any = {
                status: 1,
                message: 'Successfully updated stock .',
                data: productValue,
            };
            return response.status(200).send(successResponse);
        } else {
            const errorResponse: any = {
                status: 0,
                message: 'unable to update',
            };
            return response.status(400).send(errorResponse);
        }
    }
    // Product Variants update Product API
    /**
     * @api {Post} /api/product-variant Product Variants Update Product API
     * @apiGroup Product
     * @apiHeader {String} Authorization
     * @apiParam (Request body) {Number} productId productId
     * @apiParam (Request body) {String} [productVarient] productVarient
     * @apiParam (Request body) {String} [productVarientOption] productVarientOption
     * @apiParamExample {json} Input
     * {
     *  "productId": "",
     *  "productVariants" : [
     *      {
     *           "id": 1,
     *           "variantId": 1
     *      }
     *  ],
     *  "productVariantOptions" : [
     *       {
     *           "id":1,
     *           "varientName":"",
     *           "price":"",
     *           "sku":"",
     *           "quantity":1,
     *           "optionValue":[],
     *           "optionImage":[],
     *           "variantSpecialPrice": [
     *           {
     *               "productId": 1,
     *               "skuId": 1,
     *               "priority": "",
     *               "price": "",
     *               "customerGroupId": 1,
     *               "dateStart": "",
     *               "dateEnd": ""
     *           }
     *       ]
     *   },
     *           "variantValueDetails": [
     *               {
     *                   "id": 1,
     *                   "variantValueId": 1,
     *                   "variantId": 1
     *               }
     *           ]
     *       }
     *  ]
     * }
     * @apiSuccessExample {json} Success
     * HTTP/1.1 200 OK
     * {
     *      "message": "Successfully updated the Product variant",
     *      "status": "1"
     * }
     * @apiSampleRequest /api/product-variant
     * @apiErrorExample {json} updateProduct error
     * HTTP/1.1 500 Internal Server Error
     */
    @Post()
    @Authorized(['admin', 'product-variant-update'])
    public async updateProduct(@Body({ validate: true }) product: UpdateProductRequest, @Res() response: any): Promise<any> {
        let validatedVarient = false;
        const validateVarientPrice = product.productVariantOptions;
        if (validateVarientPrice.length > 0) {
            validatedVarient = validateVarientPrice.some(varientData => varientData.price < 0);
        }
        if (validatedVarient) {
            const errorResponse: any = {
                status: 0,
                message: 'Price should not be in negative',
            };
            return response.status(400).send(errorResponse);
        }
        const updateProduct: any = await this.productService.findOne({
            where: {
                productId: product.productId,
            },
        });
        if (!updateProduct) {
            const errorResponse: any = {
                status: 0,
                message: 'Invalid product Id.',
            };
            return response.status(400).send(errorResponse);
        }

        // update product Varient
        const productVariants = product.productVariants;

        const productVariantDetails: ProductVarient[] = [];

        if (product.reShuffle) {
            await this.productVarientService.delete({ productId: updateProduct.productId });
            const existingProductVariantOptions = await this.productVarientOptionService.findAll({ where: { productId: updateProduct.productId } });
            const skuIds = existingProductVariantOptions.map((existingProductVariantOption) => existingProductVariantOption.skuId);
            await this.skuService.delete({ id: In(skuIds) });
        }

        if (productVariants.length > 0) {
            const productVarient: ProductVarient[] = [];
            for (const productVariant of productVariants) {
                const newProductVarient = new ProductVarient();
                if (productVariant.id) {
                    newProductVarient.id = productVariant.id;
                }
                newProductVarient.productId = updateProduct.productId;
                newProductVarient.variantId = productVariant.variantId;
                newProductVarient.isActive = 1;
                productVarient.push(newProductVarient);
            }
            productVariantDetails.push(...await this.productVarientService.bulkSave(productVarient));
        }

        // update product Varient option
        const varientOptions = product.productVariantOptions;
        let totalQty = 0;
        let basePrice: any = 0;
        if (varientOptions.length > 0) {
            basePrice = varientOptions[0].price;
            for (const varientOption of varientOptions) {
                if (varientOption.id) {
                    const pdtVarientOption = await this.productVarientOptionService.findOne({ where: { id: varientOption.id } });
                    if (pdtVarientOption) {
                        // tslint:disable-next-line:no-shadowed-variable
                        const sku = await this.skuService.findOne({ where: { id: pdtVarientOption.skuId } });
                        if (sku) {
                            sku.skuName = varientOption.sku;
                            sku.price = varientOption.price;
                            sku.quantity = varientOption.quantity ? varientOption.quantity : 1;
                            totalQty += +sku.quantity;
                            sku.isActive = varientOption.isActive;
                            sku.productId = pdtVarientOption.productId;
                            await this.skuService.create(sku);

                            // create variant discount price
                            const variantDiscountPrice: any[] = varientOption.variantDiscountPrice ?? [];
                            if (variantDiscountPrice.length > 0) {
                                const createDiscountArr = [];
                                for (const discountValue of variantDiscountPrice) {
                                    if (varientOption.price <= discountValue.price) {
                                        return response.status(400).send({
                                            status: 0,
                                            message: 'discount price should be less than original price.',
                                        });
                                    }

                                    const findVariantDiscount = await this.productDiscountService.findOne({ where: { productDiscountId: discountValue?.id } });
                                    const newProductDiscount = findVariantDiscount || new ProductDiscount();
                                    newProductDiscount.productId = pdtVarientOption.productId;
                                    newProductDiscount.quantity = 1;
                                    newProductDiscount.skuId = sku.id;
                                    newProductDiscount.priority = discountValue.priority;
                                    newProductDiscount.price = discountValue.price;
                                    newProductDiscount.dateStart = discountValue.dateStart;
                                    newProductDiscount.dateEnd = discountValue.dateEnd;
                                    createDiscountArr.push(newProductDiscount);
                                }
                                await this.productDiscountService.create(createDiscountArr);
                            }

                            // create variant special price
                            const variantSpecialPrice: any[] = varientOption.variantSpecialPrice ?? [];
                            if (variantSpecialPrice.length > 0) {
                                const createSpecialArr = [];
                                for (const specialValue of variantSpecialPrice) {
                                    if (varientOption.price < specialValue.price) {
                                        return response.status(400).send({
                                            status: 0,
                                            message: 'special price should be less than original price.',
                                        });
                                    }
                                    const findVariantSpecial = await this.productSpecialService.findOne({ where: { productSpecialId: specialValue?.id } });
                                    const productSpecial = findVariantSpecial || new ProductSpecial();
                                    productSpecial.productId = pdtVarientOption.productId;
                                    productSpecial.customerGroupId = specialValue.customerGroupId ?? 0;
                                    productSpecial.skuId = sku.id;
                                    productSpecial.priority = specialValue.priority;
                                    productSpecial.price = specialValue.price;
                                    productSpecial.dateStart = specialValue.dateStart;
                                    productSpecial.dateEnd = specialValue.dateEnd;
                                    createSpecialArr.push(productSpecial);
                                }
                                await this.productSpecialService.create(createSpecialArr);
                            }
                        }
                        pdtVarientOption.isActive = varientOption.isActive;
                        await this.productVarientOptionService.create(pdtVarientOption);

                        const variantValueDetails = varientOption.variantValueDetails;
                        const varientValue: ProductVarientOptionDetail[] = [];
                        for (const variantValueDetail of variantValueDetails) {
                            await this.productVarientOptionDetailService.delete({ productVarientOptionId: pdtVarientOption.id, variantValueId: variantValueDetail.variantValueId });
                            const newProductVarientOptionDetail = new ProductVarientOptionDetail();
                            newProductVarientOptionDetail.productVarientOptionId = pdtVarientOption.id;
                            newProductVarientOptionDetail.variantValueId = variantValueDetail.variantValueId;
                            newProductVarientOptionDetail.productVariantId = (productVariantDetails.find((productVariantDetail) => productVariantDetail.variantId === variantValueDetail.variantId)).id;
                            varientValue.push(newProductVarientOptionDetail);
                        }
                        await this.productVarientOptionDetailService.bulkSave(varientValue);

                        if (varientOption.optionImage) {
                            await this.productVarientOptionImageService.delete({ productVarientOptionId: varientOption.id });
                            const varientOptionsImages = varientOption.optionImage;
                            const image: ProductVarientOptionImage[] = [];
                            for (const varientOptionsImage of varientOptionsImages) {
                                const newProductVarientOptionImage = new ProductVarientOptionImage();
                                newProductVarientOptionImage.productVarientOptionId = varientOption.id;
                                newProductVarientOptionImage.image = varientOptionsImage.image;
                                newProductVarientOptionImage.containerName = varientOptionsImage.containerName;
                                newProductVarientOptionImage.defaultImage = varientOptionsImage.defaultImage;
                                newProductVarientOptionImage.sortOrder = varientOptionsImage.sortOrder;
                                image.push(newProductVarientOptionImage);
                            }
                            await this.productVarientOptionImageService.bulkSave(image);
                        }

                    } else {
                        const errorResponse: any = {
                            status: 0,
                            message: 'Invalid product Varient Option Id.',
                        };
                        return response.status(400).send(errorResponse);
                    }
                } else {
                    const newSkus = new Sku();
                    const find = await this.skuService.findOne({ where: { skuName: varientOption.sku } });
                    if (find) {
                        const errorResponse: any = {
                            status: 0,
                            message: 'Duplicate sku name, give some other name for varient',
                        };
                        return response.status(400).send(errorResponse);
                    }
                    newSkus.skuName = varientOption.sku;
                    newSkus.price = varientOption.price.toString();
                    newSkus.quantity = varientOption.quantity ? varientOption.quantity : 1;
                    totalQty += +newSkus.quantity;
                    newSkus.isActive = varientOption.isActive;
                    const saveSkus = await this.skuService.create(newSkus);
                    const newProductVarientOption: any = new ProductVarientOption();
                    newProductVarientOption.productId = updateProduct.productId;
                    newProductVarientOption.skuId = saveSkus.id;
                    newProductVarientOption.varientName = varientOption.varientName;
                    newProductVarientOption.isActive = varientOption.isActive;
                    const val = await this.productVarientOptionService.create(newProductVarientOption);

                    // create variant discount price
                    const variantDiscountPrice: any[] = varientOption.variantDiscountPrice ?? [];
                    if (variantDiscountPrice.length > 0) {
                        const createDiscountArr = [];
                        for (const discountValue of variantDiscountPrice) {
                            if (varientOption.price <= discountValue.price) {
                                return response.status(400).send({
                                    status: 0,
                                    message: 'discount price should be less than original price.',
                                });
                            }
                            const newProductDiscount = new ProductDiscount();
                            newProductDiscount.productId = val.productId;
                            newProductDiscount.quantity = 1;
                            newProductDiscount.skuId = saveSkus.id;
                            newProductDiscount.priority = discountValue.priority;
                            newProductDiscount.price = discountValue.price;
                            newProductDiscount.dateStart = discountValue.dateStart;
                            newProductDiscount.dateEnd = discountValue.dateEnd;
                            createDiscountArr.push(newProductDiscount);
                        }
                        await this.productDiscountService.create(createDiscountArr);
                    }

                    // create variant special price
                    const variantSpecialPrice: any[] = varientOption.variantSpecialPrice ?? [];
                    if (variantSpecialPrice.length > 0) {
                        const createSpecialArr = [];
                        for (const specialValue of variantSpecialPrice) {
                            if (varientOption.price < specialValue.price) {
                                return response.status(400).send({
                                    status: 0,
                                    message: 'special price should be less than original price.',
                                });
                            }
                            const productSpecial = new ProductSpecial();
                            productSpecial.productId = val.productId;
                            productSpecial.customerGroupId = specialValue.customerGroupId ?? 0;
                            productSpecial.skuId = saveSkus.id;
                            productSpecial.priority = specialValue.priority;
                            productSpecial.price = specialValue.price;
                            productSpecial.dateStart = specialValue.dateStart;
                            productSpecial.dateEnd = specialValue.dateEnd;
                            createSpecialArr.push(productSpecial);
                        }
                        await this.productSpecialService.create(createSpecialArr);
                    }

                    // --
                    const variantValueDetails = varientOption.variantValueDetails;
                    const varientValue: ProductVarientOptionDetail[] = [];
                    for (const variantValueDetail of variantValueDetails) {
                        const newProductVarientOptionDetail = new ProductVarientOptionDetail();
                        newProductVarientOptionDetail.productVarientOptionId = val.id;
                        newProductVarientOptionDetail.variantValueId = variantValueDetail.variantValueId;
                        newProductVarientOptionDetail.productVariantId = (productVariantDetails.find((productVariantDetail) => productVariantDetail.variantId === variantValueDetail.variantId)).id;
                        varientValue.push(newProductVarientOptionDetail);
                    }
                    await this.productVarientOptionDetailService.bulkSave(varientValue);
                    // --
                    const varientOptionsImages = varientOption.optionImage;
                    const image: ProductVarientOptionImage[] = [];
                    for (const varientOptionsImage of varientOptionsImages) {
                        const newProductVarientOptionImage: any = new ProductVarientOptionImage();
                        newProductVarientOptionImage.productVarientOptionId = val.id;
                        newProductVarientOptionImage.image = varientOptionsImage.image;
                        newProductVarientOptionImage.containerName = varientOptionsImage.containerName;
                        newProductVarientOptionImage.defaultImage = varientOptionsImage.defaultImage;
                        newProductVarientOptionImage.sortOrder = varientOptionsImage.sortOrder;
                        image.push(newProductVarientOptionImage);
                    }
                    await this.productVarientOptionImageService.bulkSave(image);
                }
            }
        }

        // Update Over Stock and Base Price
        const sku = await this.skuService.findOne({ where: { id: updateProduct.skuId } });
        sku.quantity = varientOptions.length > 0 ? totalQty : updateProduct.quantity;
        sku.price = varientOptions.length > 0 ? basePrice : updateProduct.price;
        await this.skuService.create(sku);
        // --

        // Change Product isSimplified status
        const varientSimplified = product.productVariants;

        if (varientSimplified.length > 0) {
            updateProduct.isSimplified = 0;
        } else {
            updateProduct.isSimplified = 1;
        }
        // --

        await this.productService.create(updateProduct);

        const successResponse: any = {
            status: 1,
            message: 'Successfully updated the Product variant',
        };
        return response.status(200).send(successResponse);

    }
    // Inventory Product List API
    /**
     * @api {Get} /api/product-variants/sku Update Product Id In Sku API
     * @apiGroup Product
     * @apiHeader {String} Authorization
     * @apiParam (Request body) {Number} limit limit
     * @apiParam (Request body) {Number} offset offset
     * @apiParam (Request body) {Number} count count in number or boolean
     * @apiSuccessExample {json} Success
     * HTTP/1.1 200 OK
     * {
     *      "status": "1"
     *      "message": "Successfully got the complete product list",
     * }
     * @apiSampleRequest /api/product-variants/sku
     * @apiErrorExample {json} updateProductList error
     * HTTP/1.1 500 Internal Server Error
     */
    @Get('/sku')
    @Authorized()
    public async updateProductList(@QueryParam('limit') limit: number, @QueryParam('offset') offset: number, @QueryParam('count') count: number | boolean, @Res() response: any): Promise<any> {
        const select = ['productId', 'skuId', 'isSimplified', 'isSpecification'];
        const productLists: any = await this.productService.list(limit, offset, select, [], [], 0, 0, count);
        if (count) {
            const successRes: any = {
                status: 1,
                message: 'Successfully got count ',
                data: productLists,
            };
            return response.status(200).send(successRes);
        }
        const promise = productLists.map(async (result: any) => {
            if (+result.isSimplified === 0) {
                const productvarientList = await this.productVarientOptionService.findAll({
                    select: ['id', 'productId', 'skuId', 'varientName', 'isActive', 'createdDate'],
                    where: { productId: result.productId },
                });
                const skuArr: any = [];
                for (const val of productvarientList) {
                    const sku = await this.skuService.findOne({
                        where: { id: val.skuId },
                    });
                    sku.productId = result.productId;
                    skuArr.push(sku);
                }
                await this.skuService.create(skuArr);
                const skuDataV = await this.skuService.findOne({
                    where: { id: result.skuId },
                });
                skuDataV.productId = result.productId;
                await this.skuService.create(skuDataV);
            } else {
                const skuData = await this.skuService.findOne({
                    where: { id: result.skuId },
                });
                skuData.productId = result.productId;
                await this.skuService.create(skuData);
            }
        });
        await Promise.all(promise);
        const successResponse: any = {
            status: 1,
            message: 'Successfully got the complete product list. ',
        };
        return response.status(200).send(successResponse);
    }
    // Delete Product Varient Option API
    /**
     * @api {Delete} /api/product-variants/:id Delete Product Varient Option API
     * @apiGroup Product
     * @apiHeader {String} Authorization
     * @apiSuccessExample {json} Success
     * HTTP/1.1 200 OK
     * {
     *      "message": "Successfully Deleted Product Variant.",
     *      "status": "1"
     * }
     * @apiSampleRequest /api/product-variants/:id
     * @apiErrorExample {json} DeleteProductVarient error
     * HTTP/1.1 500 Internal Server Error
     */
    @Delete('/:id')
    @Authorized()
    public async deleteProductVarient(@Param('id') id: number, @Res() response: any, @Req() request: any): Promise<any> {

        const productVariant = await this.productVarientService.findOne({
            where: {
                id,
            },
        });

        if (!productVariant) {
            return response.status(400).send({
                status: 0,
                message: `Invalid Product Variant Id..!`,
            });
        }

        const productVariantOptionDetail = await this.productVarientOptionDetailService.findAll({
            where: {
                productVariantId: productVariant.id,
            },
        });

        const productVarientOptions = await this.productVarientOptionService.findAll({
            where: {
                id: In(productVariantOptionDetail.map((productVariantOptionDet) => productVariantOptionDet.productVarientOptionId)),
            },
        });

        const orderProductExist: any[] = [];

        for (const productVarientOption of productVarientOptions) {
            const sku = await this.skuService.findOne({
                where: {
                    id: productVarientOption.skuId,
                },
            });
            const orderProduct = await this.orderProductService.productVarientPaymentProcess(sku.skuName);

            if (orderProduct) {
                orderProductExist.push(orderProduct);
            }
        }

        if (orderProductExist.length) {
            const errorResponse: any = {
                status: 0,
                message: 'You cannot delete this variant as this particular variants under product is already ordered.',
                data: productVarientOptions,
            };
            return response.status(400).send(errorResponse);
        }

        await this.skuService.bulkDelete({ id: In(productVarientOptions.map((productVarientOption) => productVarientOption.skuId)) });
        await this.productVarientOptionService.bulkDelete({ id: In(productVarientOptions.map((productVarientOption) => productVarientOption.id)) });
        await this.productVarientService.delete(id);

        return response.status(200).send({
            status: 1,
            message: `Successfully Deleted Product Variant.`,
        });
    }

    // Delete Product Varient Option API
    /**
     * @api {Delete} /api/product-variants/variant-option/:id Delete Product Varient Option API
     * @apiGroup Product
     * @apiHeader {String} Authorization
     * @apiSuccessExample {json} Success
     * HTTP/1.1 200 OK
     * {
     *      "message": "Successfully deleted product variant.",
     *      "status": "1"
     * }
     * @apiSampleRequest /api/product-variants/variant-option/:id
     * @apiErrorExample {json} Delete ProductVarientOption error
     * HTTP/1.1 500 Internal Server Error
     */
    @Delete('/variant-option/:id')
    @Authorized(['admin', 'delete-product-variant-option'])
    public async deleteProductVarientOption(@Param('id') id: number, @Res() response: any, @Req() request: any): Promise<any> {
        const productVarientOptionId = await this.productVarientOptionService.findOne({
            where: {
                id,
            },
        });
        if (!productVarientOptionId) {
            const errorResponse: any = {
                status: 0,
                message: 'Invalid id.',
            };
            return response.status(400).send(errorResponse);
        }
        const sku = await this.skuService.findOne({
            where: {
                id: productVarientOptionId.skuId,
            },
        });
        if (sku) {
            const orderProductId = await this.orderProductService.productVarientPaymentProcess(sku.skuName);
            if (orderProductId) {
                const errorResponse: any = {
                    status: 0,
                    message: 'You cannot delete this variant as this particular variant under product is already ordered.',
                };
                return response.status(400).send(errorResponse);
            }
            await this.skuService.delete({ id: productVarientOptionId.skuId });
        }
        const productVarientOption = await this.productVarientOptionService.delete(id);
        const successResponse: any = {
            status: 1,
            message: 'Successfully deleted product variant.',
            data: productVarientOption,
        };
        return response.status(200).send(successResponse);
    }
}
