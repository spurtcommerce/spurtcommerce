/*
* Spurtcommerce
* https://www.spurtcommerce.com
* Copyright (c) 2023  Spurtcommerce E-solutions Private Limited
* Author Spurtcommerce E-solutions Private Limited <support@spurtcommerce.com>
* Licensed under the MIT license.
*/

import { ProductService } from '../../core/services/ProductService';
import { ProductVirtual } from '../../core/models/ProductVirtual';
import { ProductVirtualService } from '../../core/services/ProductVirtualService';
import 'reflect-metadata';
import { Authorized, Body, Get, JsonController, Param, Post, Req, Res } from 'routing-controllers';
import { CreateVirtualProductRequest } from './requests/CreateVirtualProductRequest';
import { env } from '../../../env';
import { S3Service } from '../../core/services/S3Service';
import { ImageService } from '../../core/services/ImageService';
import * as fs from 'fs';
import { VendorProductService } from '../../core/services/VendorProductService';
import { Service } from 'typedi';
// import { CheckAddonMiddleware } from '../../../../src/api/core/middlewares/AddonValidationMiddleware';

// @UseBefore(CheckAddonMiddleware)
@Service()
@JsonController('/vendor-product-virtual')
export class VendorProductVirtualController {

    constructor(
        private productVirtualService: ProductVirtualService,
        private productService: ProductService,
        private s3Service: S3Service,
        private imageService: ImageService,
        private vendorProductService: VendorProductService
    ) {
    }

    /**
     * @api {post} /api/vendor-product-virtual Create Vendor Product Virtual
     * @apiGroup Vendor Virtual Product
     * @apiHeader {String} Authorization Bearer token
     *
     * @apiParam (Request Body) {Number} productId Product ID
     * @apiParam (Request Body) {Number} skuId SKU ID
     * @apiParam (Request Body) {String} fileName File name of the virtual product
     * @apiParam (Request Body) {String} filePath File path of the virtual product
     *
     * @apiSuccessExample {json} Success
     * HTTP/1.1 200 OK
     * {
     *   "status": 1,
     *   "message": "Successfully created product virtual.",
     *   "data": {}
     * }
     *
     * @apiSampleRequest /api/vendor-product-virtual
     *
     * @apiErrorExample {json} Error Response
     * HTTP/1.1 500 Internal Server Error
     * {
     *   "status": 0,
     *   "message": "Internal server error."
     * }
     */
    @Post()
    @Authorized('vendor')
    public async createProductVirtual(@Body({ validate: true }) virtualParams: CreateVirtualProductRequest, @Req() request: any, @Res() response: any): Promise<any> {
        const vendorProductDetail = await this.vendorProductService.findOne({ where: { productId: virtualParams.productId, vendorId: request.user.vendorId } });
        if (!vendorProductDetail) {
            const errorResponse: any = {
                status: 0,
                message: 'invalid vendor product',
            };
            return response.status(400).send(errorResponse);
        }

        const product = await this.productService.findOne({
            where: {
                productId: virtualParams.productId,
            },
        });
        if (!product) {
            return response.status(400).send({
                status: 0,
                message: 'Invalid productId',
            });
        }
        const virtualProduct = await this.productVirtualService.findOne({ where: { productId: virtualParams.productId } });
        const newProductDigital = new ProductVirtual();
        if (virtualProduct) {
            newProductDigital.id = virtualProduct.id;
        }
        newProductDigital.productId = virtualParams.productId;
        newProductDigital.skuId = virtualParams.skuId;
        newProductDigital.fileName = virtualParams.fileName;
        newProductDigital.filePath = virtualParams.filePath;

        const saveProduct = await this.productVirtualService.create(newProductDigital);

        return response.status(200).send({
            status: 1,
            message: 'Successfully created product virtual.',
            data: saveProduct,
        });
    }

    /**
     * @api {get} /api/vendor-product-virtual/:productId Get Vendor Product Virtual
     * @apiGroup Vendor Virtual Product
     * @apiHeader {String} Authorization Bearer token
     *
     * @apiParam (URL Parameter) {Number} productId Product ID
     *
     * @apiSuccessExample {json} Success
     * HTTP/1.1 200 OK
     * {
     *   "status": 1,
     *   "message": "Successfully fetched product virtual.",
     *   "data": [
     *     {}
     *   ]
     * }
     *
     * @apiSampleRequest /api/vendor-product-virtual/:productId
     *
     * @apiErrorExample {json} Error Response
     * HTTP/1.1 500 Internal Server Error
     * {
     *   "status": 0,
     *   "message": "Internal server error."
     * }
     */
    @Get('/:productId')
    @Authorized('vendor')
    public async productVirtualDetial(@Param('productId') productId: number, @Req() request: any, @Res() response: any): Promise<any> {
        const vendorProductDetail = await this.vendorProductService.findOne({ where: { productId, vendorId: request.user.vendorId } });
        if (!vendorProductDetail) {
            const errorResponse: any = {
                status: 0,
                message: 'invalid vendor product',
            };
            return response.status(400).send(errorResponse);
        }
        const productValue = await this.productVirtualService.find({ where: { productId } });
        if (!productValue) {
            const errorResponse: any = {
                status: 0,
                message: 'Invalid product id.',
            };
            return response.status(400).send(errorResponse);
        }
        return response.status(200).send({
            status: 1,
            message: 'Successfully created product digital.',
            data: productValue,
        });
    }

    /**
     * @api {get} /api/vendor-product-virtual/download-product-file/:productId Download Vendor Product Virtual File
     * @apiGroup Vendor Virtual Product
     * @apiHeader {String} Authorization Bearer token
     *
     * @apiParam (URL Parameter) {Number} productId Product ID
     *
     * @apiSuccessExample {file} Success
     * HTTP/1.1 200 OK
     * Content-Disposition: attachment; filename="product-file.zip"
     * Content-Type: application/octet-stream
     *
     * [Binary file data...]
     *
     * @apiSampleRequest /api/vendor-product-virtual/download-product-file/:productId
     *
     * @apiErrorExample {json} Error Response
     * HTTP/1.1 404 Not Found
     * {
     *   "status": 0,
     *   "message": "Download Failed."
     * }
     */
    @Get('/download-product-file/:productId')
    @Authorized(['vendor'])
    public async downloadImage(@Param('productId') productId: number, @Res() response: any, @Req() request: any): Promise<any> {
        const vendorProductDetail = await this.vendorProductService.findOne({ where: { productId, vendorId: request.user.vendorId } });
        if (!vendorProductDetail) {
            const errorResponse: any = {
                status: 0,
                message: 'invalid vendor product',
            };
            return response.status(400).send(errorResponse);
        }
        const productValue = await this.productVirtualService.findOne({ where: { productId } });
        if (!productValue) {
            const errorResponse: any = {
                status: 0,
                message: 'Invalid product.',
            };
            return response.status(400).send(errorResponse);
        }
        const file = productValue.fileName;
        const filePath = productValue.filePath;
        let val: any;
        if (env.imageserver === 's3') {
            val = await this.s3Service.fileDownload(filePath, file);
        } else {
            val = await this.imageService.fileDownload(filePath, file);
        }
        if (val) {
            return new Promise((resolve, reject) => {
                response.download(val, (err, datas) => {
                    if (err) {
                        reject(err);
                    } else {
                        fs.unlinkSync(file);
                        return response.end();
                    }
                });
            });
        } else {
            return response.status(400).send({ status: 0, message: 'Download Failed.' });
        }
    }
}
