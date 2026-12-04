package com.agrimarket.service;

import com.agrimarket.config.AppProperties;
import com.agrimarket.exception.StorageException;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/**
 * Stores product images on the local filesystem under {@code app.upload.dir}.
 * The public URL contract ({@code /uploads/<name>}) is independent of storage,
 * so replacing this class with S3/Cloudinary later changes nothing upstream.
 */
@Service
public class FileStorageService {

    private static final long MAX_BYTES = 2L * 1024 * 1024;

    private static final Map<String, String> ALLOWED = Map.of(
            "image/png", "png",
            "image/jpeg", "jpg",
            "image/webp", "webp");

    private final Path uploadRoot;

    public FileStorageService(AppProperties properties) {
        this.uploadRoot = Paths.get(properties.getUpload().getDir()).toAbsolutePath().normalize();
    }

    public String storeProductImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new StorageException("EMPTY_FILE", "Please choose an image file.");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new StorageException("FILE_TOO_LARGE", "The image must be 2 MB or smaller.");
        }

        String contentType = file.getContentType() == null
                ? ""
                : file.getContentType().toLowerCase(Locale.ROOT);
        String extension = ALLOWED.get(contentType);
        if (extension == null) {
            throw new StorageException("INVALID_FILE_TYPE", "Only PNG, JPEG and WebP images are allowed.");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new StorageException("FILE_STORAGE_FAILED", "The image could not be read.");
        }
        if (!matchesSignature(bytes, extension)) {
            throw new StorageException("INVALID_FILE_TYPE", "The file content does not match a supported image type.");
        }

        String filename = UUID.randomUUID().toString().replace("-", "") + "." + extension;
        Path target = uploadRoot.resolve(filename).normalize();
        if (!target.startsWith(uploadRoot)) {
            throw new StorageException("INVALID_FILE_TYPE", "Invalid file name.");
        }

        try {
            Files.createDirectories(uploadRoot);
            Files.write(target, bytes);
        } catch (IOException ex) {
            throw new StorageException("FILE_STORAGE_FAILED", "The image could not be saved.");
        }
        return "/uploads/" + filename;
    }

    private static boolean matchesSignature(byte[] bytes, String extension) {
        return switch (extension) {
            case "png" -> bytes.length >= 8
                    && (bytes[0] & 0xFF) == 0x89
                    && bytes[1] == 'P' && bytes[2] == 'N' && bytes[3] == 'G'
                    && (bytes[4] & 0xFF) == 0x0D
                    && (bytes[5] & 0xFF) == 0x0A
                    && (bytes[6] & 0xFF) == 0x1A
                    && (bytes[7] & 0xFF) == 0x0A;
            case "jpg" -> bytes.length >= 3
                    && (bytes[0] & 0xFF) == 0xFF
                    && (bytes[1] & 0xFF) == 0xD8
                    && (bytes[2] & 0xFF) == 0xFF;
            case "webp" -> bytes.length >= 12
                    && bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                    && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P';
            default -> false;
        };
    }
}
